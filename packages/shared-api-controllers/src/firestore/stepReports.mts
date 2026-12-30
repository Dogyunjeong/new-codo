import { doc, runTransaction } from 'firebase/firestore';
import { requireUid, type FirestoreContext } from './FirestoreContext.mts';
import { snapshotToEntity } from './mappers.mts';
import type { ProgressPost, ReportReason, StepReport } from './types.mts';

/** Safe to repeat: the first report of a step stays as it is. */
export const saveStepReport = async (
  ctx: FirestoreContext,
  stepId: string,
  reason: ReportReason,
): Promise<void> => {
  const uid = requireUid(ctx);
  const reportRef = doc(ctx.db, 'reports', `${uid}_${stepId}`);
  const postRef = doc(ctx.db, 'posts', stepId);

  await runTransaction(ctx.db, async (transaction) => {
    const existingReport = await transaction.get(reportRef);

    if (existingReport.exists()) {
      return;
    }

    const post = snapshotToEntity<ProgressPost>(await transaction.get(postRef));

    if (!post) {
      throw new Error('Step not found');
    }

    if (post.userId === uid) {
      throw new Error('Cannot report your own step');
    }

    const report: StepReport = {
      id: reportRef.id,
      reporterId: uid,
      stepId,
      reportedUserId: post.userId,
      reason,
      createdAt: new Date(),
    };
    transaction.set(reportRef, report);
  });
};
