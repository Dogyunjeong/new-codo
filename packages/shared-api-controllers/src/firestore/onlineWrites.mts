import {
  runTransaction,
  type DocumentData,
  type DocumentReference,
  type Transaction,
  type UpdateData,
} from 'firebase/firestore';
import { MAX_BATCH_WRITES, runInSequence, splitIntoChunks } from './chunks.mts';
import { requireUid, type FirestoreContext } from './FirestoreContext.mts';

export interface PlannedUpdate {
  ref: DocumentReference;
  changes: UpdateData<DocumentData>;
}

/**
 * A transaction for the signed-in user. Asks once more who that is right before it
 * saves: the context of an account deletion throws when it is somebody else by now.
 */
export const runSignedInTransaction = async <T,>(
  ctx: FirestoreContext,
  update: (transaction: Transaction) => Promise<T>,
): Promise<T> =>
  runTransaction(ctx.db, async (transaction) => {
    const result = await update(transaction);
    requireUid(ctx);

    return result;
  });

/**
 * Save several writes together, or none of them. Without a connection this
 * fails after a few seconds, while setDoc, updateDoc, deleteDoc and batches
 * would wait for the connection without ever telling the screen.
 */
export const commitWrites = async (
  ctx: FirestoreContext,
  addWrites: (transaction: Transaction) => void,
): Promise<void> =>
  runSignedInTransaction(ctx, async (transaction) => {
    addWrites(transaction);
  });

/** Any number of updates, in order. One batch is saved after the other, so it can stop halfway. */
export const updateDocuments = async (
  ctx: FirestoreContext,
  updates: PlannedUpdate[],
): Promise<void> =>
  runInSequence(splitIntoChunks(updates, MAX_BATCH_WRITES), (updateChunk) =>
    commitWrites(ctx, (transaction) => {
      updateChunk.forEach(({ ref, changes }) => transaction.update(ref, changes));
    }),
  );

/** Any number of deletions, in batches like `updateDocuments`. */
export const deleteDocuments = async (
  ctx: FirestoreContext,
  refs: DocumentReference[],
): Promise<void> =>
  runInSequence(splitIntoChunks(refs, MAX_BATCH_WRITES), (refChunk) =>
    commitWrites(ctx, (transaction) => {
      refChunk.forEach((ref) => transaction.delete(ref));
    }),
  );
