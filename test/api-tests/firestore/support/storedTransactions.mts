import { randomUUID } from 'node:crypto';
import { FirebaseError } from 'firebase/app';
import type { Transaction } from 'firebase/firestore';
import { readFromStoredDocuments, server } from './storedDocuments.mts';
import { isWriteAllowed, type StoredChanges } from './storedRules.mts';

type FirestoreSdk = typeof import('firebase/firestore');
type StoredData = Record<string, unknown>;
type Update<Result> = (transaction: Transaction) => Promise<Result>;

/** As often as the SDK tries when a document changes meanwhile. */
const MAX_ATTEMPTS = 5;

const DELETED_FIELD = Symbol('deleteField');

interface Increment {
  increment: number;
}

const NO_HOOKS = {
  /** Lets somebody else act after the lookups of the app, right before its next transaction. */
  beforeNext: async (): Promise<void> => undefined,
  /** The SDK runs a transaction again when the answer to its first commit got lost. */
  isEveryOneRepeated: false,
};

/** What a test does around the transactions of the fake server. */
export const transactionHooks = { ...NO_HOOKS };

export const removeTransactionHooks = (): void => {
  Object.assign(transactionHooks, NO_HOOKS);
};

/** Lets the given number of transactions through, and the next one fail. */
export const loseConnectionAfter = (transactionsCount: number): void => {
  transactionHooks.beforeNext = async () => {
    if (transactionsCount === 0) {
      throw new Error('connection lost');
    }

    loseConnectionAfter(transactionsCount - 1);
  };
};

// ----- Values -----

const isPlainObject = (value: unknown): value is StoredData =>
  typeof value === 'object' && value !== null && value.constructor === Object;

/** The app creates its database with `ignoreUndefinedProperties`. */
const withoutUndefined = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(withoutUndefined);
  }

  if (!isPlainObject(value)) {
    return value;
  }

  return Object.fromEntries(
    Object.entries(value)
      .filter(([, fieldValue]) => fieldValue !== undefined)
      .map(([key, fieldValue]) => [key, withoutUndefined(fieldValue)]),
  );
};

const isIncrement = (value: unknown): value is Increment =>
  isPlainObject(value) && 'increment' in value;

const toStoredValue = (storedValue: unknown, newValue: unknown): unknown => {
  if (isIncrement(newValue)) {
    return ((storedValue as number | undefined) ?? 0) + newValue.increment;
  }

  return withoutUndefined(newValue);
};

const mergeChanges = (data: StoredData, changes: StoredData): StoredData =>
  Object.fromEntries(
    Object.entries({
      ...data,
      ...Object.fromEntries(
        Object.entries(changes)
          .filter(([, value]) => value !== undefined)
          .map(([key, value]) => [key, toStoredValue(data[key], value)]),
      ),
    }).filter(([, value]) => value !== DELETED_FIELD),
  );

// ----- Transactions -----

const commit = (changes: StoredChanges): void => {
  const refusedPath = [...changes.keys()].find((path) => !isWriteAllowed(changes, path));

  if (refusedPath) {
    throw new FirebaseError('permission-denied', `The rules refuse to write ${refusedPath}`);
  }

  changes.forEach((data, path) => {
    if (data) {
      server.documents.set(path, data);
      return;
    }

    server.documents.delete(path);
  });
};

const runOnce = async <Result,>(
  readDocument: FirestoreSdk['getDoc'],
  update: Update<Result>,
  attemptsLeft = MAX_ATTEMPTS,
): Promise<Result> => {
  const readData = new Map<string, StoredData | undefined>();
  const changes: StoredChanges = new Map();
  const getData = (path: string) =>
    changes.has(path) ? changes.get(path) : server.documents.get(path);

  const result = await update({
    get: async (ref: Parameters<FirestoreSdk['getDoc']>[0]) => {
      if (changes.size > 0) {
        throw new FirebaseError('invalid-argument', 'A transaction reads before it writes');
      }

      await readDocument(ref);
      const data = server.documents.get(ref.path);
      readData.set(ref.path, data);

      return { id: ref.id, ref, exists: () => data !== undefined, data: () => data };
    },
    set: ({ path }: { path: string }, data: StoredData) => {
      changes.set(path, withoutUndefined(data) as StoredData);
    },
    update: ({ path }: { path: string }, fieldChanges: StoredData) => {
      const data = getData(path);

      // The rules look at what is stored, so they refuse to change a document that is gone.
      if (!data) {
        throw new FirebaseError('permission-denied', `The rules refuse to update ${path}`);
      }

      changes.set(path, mergeChanges(data, fieldChanges));
    },
    delete: ({ path }: { path: string }) => {
      changes.set(path, undefined);
    },
  } as unknown as Transaction);
  const isOutdated = [...readData].some(([path, data]) => server.documents.get(path) !== data);

  if (isOutdated && attemptsLeft === 1) {
    throw new FirebaseError('aborted', 'The documents kept changing');
  }

  if (isOutdated) {
    return runOnce(readDocument, update, attemptsLeft - 1);
  }

  commit(changes);
  return result;
};

interface FoundDocument {
  id: string;
  path: string;
}

/** Reads and writes of the SDK, all on `server`. Use it with `vi.mock`. */
export const readAndWriteStoredDocuments = (firestore: FirestoreSdk): FirestoreSdk => {
  const sdk = readFromStoredDocuments(firestore);

  return {
    ...sdk,
    // Without an id, the SDK makes up one for a new document.
    doc: (parent: Parameters<FirestoreSdk['doc']>[0], ...segments: string[]) => {
      const [firstSegment = randomUUID(), ...otherSegments] = segments;
      return sdk.doc(parent, firstSegment, ...otherSegments);
    },
    getDocsFromServer: async (query: Parameters<FirestoreSdk['getDocsFromServer']>[0]) => {
      const { docs, size } = await sdk.getDocsFromServer(query);
      const foundDocuments = docs as unknown as FoundDocument[];

      return {
        docs: foundDocuments.map((found) => ({
          ...found,
          ref: { id: found.id, path: found.path },
        })),
        size,
      };
    },
    deleteField: () => DELETED_FIELD,
    increment: (increment: number): Increment => ({ increment }),
    runTransaction: async <Result,>(_db: unknown, update: Update<Result>): Promise<Result> => {
      const { beforeNext } = transactionHooks;
      transactionHooks.beforeNext = NO_HOOKS.beforeNext;
      await beforeNext();
      const result = await runOnce(sdk.getDoc, update);

      if (!transactionHooks.isEveryOneRepeated) {
        return result;
      }

      return runOnce(sdk.getDoc, update);
    },
  } as unknown as FirestoreSdk;
};
