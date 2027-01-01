import type { ReportReason, StepReport } from '@base/shared-types';
import type { DocumentSnapshot } from 'firebase-admin/firestore';
import {
  assertNotDeleting,
  assertVisiblePost,
  getPostRef,
  isVisiblePost,
  PartnerError,
  type PartnerContext,
} from './partnerContext.mts';

/** Sharing a deleted post again stores a new one under the same id. */
const isSharedSince = (report: DocumentSnapshot, post: DocumentSnapshot): boolean =>
  post.get('createdAt').toMillis() > report.get('createdAt').toMillis();

/**
 * Safe to repeat: the first report of a post stays as it is, also once the post is gone. Only
 * when its author shared it again since, the new report takes the place of the old one.
 */
export const reportPost = async (
  ctx: PartnerContext,
  postId: string,
  reason: ReportReason,
): Promise<void> => {
  const { db, learner } = ctx;
  const postRef = getPostRef(ctx, postId);
  const reportRef = db.collection('reports').doc(`${learner.userId}_${postId}`);

  await db.runTransaction(async (transaction) => {
    await assertNotDeleting(ctx, transaction);

    const [oldReport, post] = await transaction.getAll(reportRef, postRef);

    if (oldReport.exists && !(isVisiblePost(learner, post) && isSharedSince(oldReport, post))) {
      return;
    }

    assertVisiblePost(learner, post);
    const authorId: string = post.get('userId');

    if (authorId === learner.userId) {
      throw new PartnerError('invalid-request', 'You cannot report your own post');
    }

    const report: StepReport = {
      id: reportRef.id,
      reporterId: learner.userId,
      stepId: postId,
      reportedUserId: authorId,
      reason,
      createdAt: new Date(),
    };
    transaction.set(reportRef, report);
  });
};
