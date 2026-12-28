import { FirebaseError } from 'firebase/app';
import type { FirestoreContext } from '@base/shared-api-controllers/firestore';

type FirestoreSdk = typeof import('firebase/firestore');
type StoredData = Record<string, unknown>;

const DOCUMENT_ID = Symbol('documentId');
const MAX_IN_FILTER_VALUES = 30;

interface Reference {
  path: string;
  id: string;
}

type Constraint =
  | { kind: 'where'; field: string | symbol; operator: string; value: unknown }
  | { kind: 'orderBy'; field: string | symbol; direction: 'asc' | 'desc' }
  | { kind: 'startAfter'; values: unknown[] }
  | { kind: 'limit'; count: number };

interface StoredQuery {
  path: string;
  constraints: Constraint[];
}

interface StoredSnapshot extends Reference {
  exists: () => boolean;
  data: () => StoredData | undefined;
}

/**
 * What the fake server holds, by path such as 'posts/step', and who asks. Reads follow
 * the parts of firestore.rules that decide what the app has to ask for.
 */
export const server = {
  documents: new Map<string, StoredData>(),
  uid: null as string | null,
  /** The collection of every query that was sent, or the path of a single document. */
  requests: [] as string[],
};

export const resetServer = (): void => {
  server.documents.clear();
  server.uid = null;
  server.requests = [];
};

/** The controllers never look into the database themselves, so an empty one will do. */
export const storedContext: FirestoreContext = {
  db: {} as FirestoreContext['db'],
  storage: {} as FirestoreContext['storage'],
  getCurrentUid: () => server.uid,
};

// ----- Rules -----

const refuse = (path: string): never => {
  throw new FirebaseError('permission-denied', `The rules refuse ${path}`);
};

const isReadable = (data: StoredData | undefined): boolean =>
  !data || data.isPrivate === false || data.userId === server.uid;

const checkDocument = (path: string): void => {
  const isProtected = path.startsWith('posts/') || path.startsWith('journeys/');

  if (isProtected && !isReadable(server.documents.get(path))) {
    refuse(path);
  }
};

const hasFilter = ({ constraints }: StoredQuery, field: string, value: unknown): boolean =>
  constraints.some(
    (constraint) =>
      constraint.kind === 'where' &&
      constraint.field === field &&
      constraint.operator === '==' &&
      constraint.value === value,
  );

const isDocumentIdFilter = (constraint: Constraint): boolean =>
  constraint.kind === 'where' && constraint.field === DOCUMENT_ID;

const checkQuery = (query: StoredQuery): void => {
  const isOwn = hasFilter(query, 'userId', server.uid);
  const [, postId] = query.path.match(/^posts\/([^/]+)\/likes$/) ?? [];

  if (
    ['posts', 'journeys'].includes(query.path) &&
    !isOwn &&
    !hasFilter(query, 'isPrivate', false)
  ) {
    refuse(query.path);
  }

  // The rules look at each of these documents, and refuse all when one is gone or private.
  if (query.path === 'posts' && query.constraints.some(isDocumentIdFilter)) {
    refuse(query.path);
  }

  if (query.path === '**/likes' && !isOwn) {
    refuse(query.path);
  }

  if (postId) {
    checkDocument(`posts/${postId}`);
  }
};

// ----- Queries -----

const toReference = (path: string): Reference => ({ path, id: path.split('/').at(-1) ?? '' });

const toSnapshot = (path: string): StoredSnapshot => ({
  ...toReference(path),
  exists: () => server.documents.has(path),
  data: () => server.documents.get(path),
});

const joinPath = (parent: { path?: string }, segments: string[]): string => {
  const path = [parent.path, ...segments].filter((segment) => segment !== undefined).join('/');

  if (path.split('/').some((segment) => !segment)) {
    throw new FirebaseError('invalid-argument', `"${path}" is not a path`);
  }

  return path;
};

const getValue = ({ id, data }: StoredSnapshot, field: string | symbol): unknown => {
  if (field === DOCUMENT_ID) {
    return id;
  }

  return String(field)
    .split('.')
    .reduce<unknown>((value, key) => (value as StoredData | undefined)?.[key], data());
};

const toComparable = (value: unknown): unknown => (value instanceof Date ? value.getTime() : value);

const compareValues = (valueA: unknown, valueB: unknown): number => {
  const [comparableA, comparableB] = [valueA, valueB].map(toComparable) as [number, number];

  if (comparableA === comparableB) {
    return 0;
  }

  return comparableA < comparableB ? -1 : 1;
};

const isInCollection = (path: string, collectionPath: string): boolean => {
  const parentPath = path.split('/').slice(0, -1).join('/');

  if (collectionPath.startsWith('**/')) {
    return parentPath.endsWith(collectionPath.slice(2));
  }

  return parentPath === collectionPath;
};

const runQuery = (query: StoredQuery): StoredSnapshot[] => {
  const ofKind = <Kind extends Constraint['kind']>(kind: Kind) =>
    query.constraints.filter(
      (constraint): constraint is Extract<Constraint, { kind: Kind }> => constraint.kind === kind,
    );
  const orders = ofKind('orderBy');
  const [start] = ofKind('startAfter');
  const [limit] = ofKind('limit');

  const compareWith = (values: unknown[], otherValues: unknown[]): number =>
    orders.reduce((result, { direction }, index) => {
      const comparison = compareValues(values[index], otherValues[index]);
      return result || (direction === 'desc' ? -comparison : comparison);
    }, 0);
  const toOrderValues = (snapshot: StoredSnapshot): unknown[] =>
    orders.map(({ field }) => getValue(snapshot, field));

  return (
    [...server.documents.keys()]
      .filter((path) => isInCollection(path, query.path))
      .map(toSnapshot)
      .filter((snapshot) =>
        ofKind('where').every(({ field, operator, value }) => {
          const storedValue = getValue(snapshot, field);
          return operator === 'in'
            ? (value as unknown[]).includes(storedValue)
            : storedValue === value;
        }),
      )
      // A document without the field is missing from the index, so also from the result.
      .filter((snapshot) => toOrderValues(snapshot).every((value) => value !== undefined))
      .sort((snapshotA, snapshotB) =>
        compareWith(toOrderValues(snapshotA), toOrderValues(snapshotB)),
      )
      .filter((snapshot) => !start || compareWith(toOrderValues(snapshot), start.values) > 0)
      .slice(0, limit?.count)
  );
};

const toWhere = (field: string | symbol, operator: string, value: unknown): Constraint => {
  const values = operator === 'in' ? (value as unknown[]) : [value];
  const isTooLong = values.length === 0 || values.length > MAX_IN_FILTER_VALUES;
  const isIdInvalid = field === DOCUMENT_ID && values.some((id) => !/^[^/]+$/.test(String(id)));

  if (isTooLong || isIdInvalid || values.includes(undefined)) {
    throw new FirebaseError('invalid-argument', `Cannot ask for ${String(field)} ${operator}`);
  }

  if (!['==', 'in'].includes(operator)) {
    throw new Error(`The fake server does not know ${operator}`);
  }

  return { kind: 'where', field, operator, value };
};

const readDocument = async ({ path }: Reference): Promise<StoredSnapshot> => {
  server.requests.push(path);
  checkDocument(path);
  return toSnapshot(path);
};

const readQuery = async (query: StoredQuery) => {
  server.requests.push(query.path);
  checkQuery(query);
  const docs = runQuery({ ...query, constraints: query.constraints ?? [] });
  return { docs, size: docs.length };
};

/** Reads of the SDK, answered from `server`. Use it with `vi.mock`. */
export const readFromStoredDocuments = (firestore: FirestoreSdk): FirestoreSdk =>
  ({
    ...firestore,
    collection: (parent: { path?: string }, ...segments: string[]) => ({
      path: joinPath(parent, segments),
      constraints: [],
    }),
    collectionGroup: (_db: unknown, name: string) => ({ path: `**/${name}`, constraints: [] }),
    doc: (parent: { path?: string }, ...segments: string[]) =>
      toReference(joinPath(parent, segments)),
    documentId: () => DOCUMENT_ID,
    query: (base: StoredQuery, ...constraints: Constraint[]) => ({
      ...base,
      constraints: [...base.constraints, ...constraints],
    }),
    where: toWhere,
    orderBy: (field: string | symbol, direction = 'asc') => ({ kind: 'orderBy', field, direction }),
    startAfter: (...values: unknown[]) => ({ kind: 'startAfter', values }),
    limit: (count: number) => ({ kind: 'limit', count }),
    getDoc: readDocument,
    getDocFromServer: readDocument,
    getDocsFromServer: readQuery,
  }) as unknown as FirestoreSdk;
