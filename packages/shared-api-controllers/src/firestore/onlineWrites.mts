import { runTransaction, type Transaction } from 'firebase/firestore';
import type { FirestoreContext } from './FirestoreContext.mts';

/**
 * Save several writes together, or none of them. Without a connection this
 * fails after a few seconds, while setDoc, updateDoc, deleteDoc and batches
 * would wait for the connection without ever telling the screen.
 */
export const commitWrites = async (
  ctx: FirestoreContext,
  addWrites: (transaction: Transaction) => void,
): Promise<void> =>
  runTransaction(ctx.db, async (transaction) => {
    addWrites(transaction);
  });
