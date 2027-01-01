import type {
  DocumentData,
  DocumentReference,
  DocumentSnapshot,
  Query,
  Transaction,
  UpdateData,
} from 'firebase-admin/firestore';
// By path: the index of that package loads the Firestore SDK for apps.
import { moveCount } from '../../../packages/shared-api-controllers/src/firestore/counts.mts';
import type { RunTransaction } from './deletionGuard.mts';

/** Few enough that other people hardly ever wait for a post that is in such a transaction. */
export const PAGE_SIZE = 100;

/** Fields with the value that each must have. */
export type Filter = Record<string, string | boolean>;

const findMatching = (documents: Query, filter: Filter): Query =>
  Object.entries(filter).reduce(
    (query, [field, value]) => query.where(field, '==', value),
    documents,
  );

const isMatching = (document: DocumentSnapshot, filter: Filter): boolean =>
  document.exists &&
  Object.entries(filter).every(([field, value]) => document.get(field) === value);

/**
 * Changes all documents that match, one transaction per page. Once it is changed, a document
 * must not match any more.
 */
const changeAll = async (
  run: RunTransaction,
  documents: Query,
  filter: Filter,
  addWrites: (transaction: Transaction, page: DocumentSnapshot[]) => void | Promise<void>,
): Promise<void> => {
  const { docs } = await findMatching(documents, filter).select().limit(PAGE_SIZE).get();

  if (docs.length === 0) {
    return;
  }

  await run(async (transaction) => {
    const currentDocs = await transaction.getAll(...docs.map(({ ref }) => ref));
    // Somebody else can have changed or deleted some since they were found.
    const matchingDocs = currentDocs.filter((document) => isMatching(document, filter));

    if (matchingDocs.length > 0) {
      await addWrites(transaction, matchingDocs);
    }
  });

  if (docs.length === PAGE_SIZE) {
    await changeAll(run, documents, filter, addWrites);
  }
};

/** Without a filter it deletes them all. */
export const deleteAll = (
  run: RunTransaction,
  documents: Query,
  filter: Filter = {},
): Promise<void> =>
  changeAll(run, documents, filter, (transaction, page) => {
    page.forEach(({ ref }) => transaction.delete(ref));
  });

export const updateAll = (
  run: RunTransaction,
  documents: Query,
  filter: Filter,
  changes: UpdateData<DocumentData>,
): Promise<void> =>
  changeAll(run, documents, filter, (transaction, page) => {
    page.forEach(({ ref }) => transaction.update(ref, changes));
  });

interface CountedIn {
  getRef: (document: DocumentSnapshot) => DocumentReference;
  countField: string;
}

/**
 * Deletes documents that another document counts, as a post counts its likes. Both change in
 * the same transaction, so a deletion that is repeated never lowers a count twice.
 */
export const deleteCounted = (
  run: RunTransaction,
  documents: Query,
  filter: Filter,
  { getRef, countField }: CountedIn,
): Promise<void> =>
  changeAll(run, documents, filter, async (transaction, page) => {
    const refsByPath = Map.groupBy(page.map(getRef), ({ path }) => path);
    const countingDocs = await transaction.getAll(...[...refsByPath.values()].map(([ref]) => ref));

    page.forEach(({ ref }) => transaction.delete(ref));
    countingDocs
      // A like can outlive its post, and a follow the profile of the other person.
      .filter(({ exists }) => exists)
      .forEach((countingDoc) => {
        const deletedCount = refsByPath.get(countingDoc.ref.path)?.length ?? 0;
        transaction.update(countingDoc.ref, {
          [countField]: moveCount(countingDoc.get(countField), -deletedCount),
        });
      });
  });
