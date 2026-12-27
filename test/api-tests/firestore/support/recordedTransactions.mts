import type { DocumentData, DocumentReference, Transaction } from 'firebase/firestore';

/** For example ['delete', 'posts/a/likes/b'] or ['update', 'posts/a', { likesCount: 0 }]. */
export type RecordedWrite = [
  method: 'set' | 'update' | 'delete',
  path: string,
  ...values: unknown[],
];

interface RecordedTransactions {
  run: <T>(db: unknown, update: (transaction: Transaction) => Promise<T>) => Promise<T>;
  /** The writes of each transaction that came to its end. */
  saved: RecordedWrite[][];
}

/**
 * Stands in for the `runTransaction` of the SDK, without any server. Every document
 * that a transaction reads holds `storedData`, or is missing without it.
 */
export const recordTransactions = (storedData?: DocumentData): RecordedTransactions => {
  const saved: RecordedWrite[][] = [];

  return {
    saved,
    run: async (_db, update) => {
      const writes: RecordedWrite[] = [];

      const record =
        (method: RecordedWrite[0]) =>
        (ref: DocumentReference, ...values: unknown[]): void => {
          writes.push([method, ref.path, ...values]);
        };

      const result = await update({
        get: async ({ id }: DocumentReference) => ({
          id,
          exists: () => storedData !== undefined,
          data: () => storedData,
        }),
        set: record('set'),
        update: record('update'),
        delete: record('delete'),
      } as unknown as Transaction);
      saved.push(writes);

      return result;
    },
  };
};
