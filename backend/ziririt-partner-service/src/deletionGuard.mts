import type { Firestore, Transaction } from 'firebase-admin/firestore';
import { PATIENTLY } from './firestoreAccess.mts';

/** Runs one of the many transactions of a deletion. It can break off between any two of them. */
export type RunTransaction = <T>(update: (transaction: Transaction) => Promise<T>) => Promise<T>;

class DeletionEndedError extends Error {
  constructor() {
    super('This deletion has ended already');
    this.name = 'DeletionEndedError';
  }
}

/**
 * Makes every transaction look first whether the deletion still goes on. Of two calls for the
 * same deletion one ends first, and the other must not touch what is stored after that.
 */
export const guardTransactions =
  (db: Firestore, isGoingOn: (transaction: Transaction) => Promise<boolean>): RunTransaction =>
  (update) =>
    db.runTransaction(async (transaction) => {
      if (!(await isGoingOn(transaction))) {
        throw new DeletionEndedError();
      }

      return update(transaction);
    }, PATIENTLY);

/** Succeeds too when another call ended the same deletion first. */
export const runUntilEnded = async (runDeletion: () => Promise<void>): Promise<void> => {
  try {
    await runDeletion();
  } catch (error) {
    if (!(error instanceof DeletionEndedError)) {
      throw error;
    }
  }
};
