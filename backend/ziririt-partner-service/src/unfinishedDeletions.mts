import type { Firestore } from 'firebase-admin/firestore';
// By path: the index of that package loads the Firestore SDK for apps.
import { runInSequence } from '../../../packages/shared-api-controllers/src/firestore/chunks.mts';
import { findUnfinishedDeletions } from './deletionMark.mts';
import { assertFromPartnerApp, finishDeletion } from './deletionOfLearner.mts';

/** Hardly any deletion takes so long. Going on with one that still runs does no harm. */
const OLD_AFTER_MILLISECONDS = 60 * 60 * 1000;

export interface FinishedDeletions {
  finishedCount: number;
  /** One for each deletion that is still not finished. */
  errors: unknown[];
}

/**
 * Finishes all deletions that broke off more than an hour ago. Without this, learners who do
 * not ask again stay locked out, and what is left of them stays stored.
 */
export const finishOldDeletions = async (db: Firestore): Promise<FinishedDeletions> => {
  const deletions = await findUnfinishedDeletions(
    db,
    new Date(Date.now() - OLD_AFTER_MILLISECONDS),
  );
  const errors: unknown[] = [];

  // One after another, as two of them can need the same posts.
  await runInSequence(deletions, async ({ userId, run }) => {
    try {
      assertFromPartnerApp(userId);
      await finishDeletion(run, db, userId);
    } catch (error) {
      // It must not keep the others from being finished.
      errors.push(error);
    }
  });

  return { finishedCount: deletions.length - errors.length, errors };
};
