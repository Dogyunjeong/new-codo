import { randomUUID } from 'node:crypto';
import type { Firestore } from 'firebase-admin/firestore';
import { guardTransactions, type RunTransaction } from './deletionGuard.mts';
import { PATIENTLY } from './firestoreAccess.mts';
import { getDeletionRef } from './partnerContext.mts';

/** Kept in partnerDeletions/{userId} until nothing else is left of the learner. */
interface DeletionMark {
  /** Tells this deletion from a later one of the same learner. */
  deletionId: string;
  startedAt: Date;
}

const goOnWith = (db: Firestore, userId: string, deletionId: unknown): RunTransaction =>
  guardTransactions(db, async (transaction) => {
    const mark = await transaction.get(getDeletionRef(db, userId));
    return mark.exists && mark.get('deletionId') === deletionId;
  });

/**
 * From then on nothing can be stored for the learner. Joins a deletion that broke off, or that
 * another call is still working on.
 */
export const startDeletion = async (db: Firestore, userId: string): Promise<RunTransaction> => {
  const markRef = getDeletionRef(db, userId);
  const deletionId = await db.runTransaction(async (transaction) => {
    const existingMark = await transaction.get(markRef);

    if (existingMark.exists) {
      return existingMark.get('deletionId');
    }

    const mark: DeletionMark = { deletionId: randomUUID(), startedAt: new Date() };
    transaction.create(markRef, mark);

    return mark.deletionId;
  }, PATIENTLY);

  return goOnWith(db, userId, deletionId);
};

export interface UnfinishedDeletion {
  userId: string;
  /** Goes on with this deletion only. The learner can have finished it since, and shared again. */
  run: RunTransaction;
}

export const findUnfinishedDeletions = async (
  db: Firestore,
  startedBefore: Date,
): Promise<UnfinishedDeletion[]> => {
  const { docs } = await db
    .collection('partnerDeletions')
    .where('startedAt', '<', startedBefore)
    .get();

  return docs.map((mark) => ({
    userId: mark.id,
    run: goOnWith(db, mark.id, mark.get('deletionId')),
  }));
};

/** The learner can share again from then on, with a new profile. */
export const endDeletion = (run: RunTransaction, db: Firestore, userId: string): Promise<void> =>
  run(async (transaction) => {
    transaction.delete(getDeletionRef(db, userId));
  });
