import {
  collection,
  doc,
  getDocsFromServer,
  query,
  runTransaction,
  where,
  type DocumentSnapshot,
} from 'firebase/firestore';
import { lowerCount } from './counts.mts';
import { getUserSummaries } from './documentLookups.mts';
import { FirestoreBaseController, requireUid } from './FirestoreContext.mts';
import { snapshotToEntity, snapshotsToEntities } from './mappers.mts';
import { toBlockId, toFollowId } from './relationIds.mts';
import type {
  ProgressPost,
  ReportReason,
  StepReport,
  UserBlock,
  UserSummary,
} from './types.mts';

/** One side's counts after the follows between two people have ended. */
const toCountsAfterFollowsEnd = (
  user: DocumentSnapshot,
  isFollowingOther: boolean,
  isFollowedByOther: boolean,
): { followingCount?: number; followersCount?: number } => ({
  ...(isFollowingOther && { followingCount: lowerCount(user, 'followingCount') }),
  ...(isFollowedByOther && { followersCount: lowerCount(user, 'followersCount') }),
});

/**
 * Reporting steps and blocking people.
 *
 * Layout:
 *  - reports/{reporterId}_{stepId}
 *  - blocks/{blockerId}_{blockedId}
 */
export class FirestoreSafetyController extends FirestoreBaseController {
  /** Safe to repeat: the first report of a step stays as it is. */
  public reportStep = async (stepId: string, reason: ReportReason): Promise<void> => {
    const uid = requireUid(this.ctx);
    const reportRef = doc(this.ctx.db, 'reports', `${uid}_${stepId}`);
    const postRef = doc(this.ctx.db, 'posts', stepId);

    await runTransaction(this.ctx.db, async (transaction) => {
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

  /** Also ends the follows between the two, both ways. Safe to repeat. */
  public blockUser = async (userId: string): Promise<void> => {
    const uid = requireUid(this.ctx);

    if (uid === userId) {
      throw new Error('Cannot block yourself');
    }

    const blockRef = doc(this.ctx.db, 'blocks', toBlockId(uid, userId));
    const ownFollowRef = doc(this.ctx.db, 'follows', toFollowId(uid, userId));
    const otherFollowRef = doc(this.ctx.db, 'follows', toFollowId(userId, uid));
    const ownUserRef = doc(this.ctx.db, 'users', uid);
    const otherUserRef = doc(this.ctx.db, 'users', userId);

    await runTransaction(this.ctx.db, async (transaction) => {
      const [existingBlock, ownFollow, otherFollow, ownUser, otherUser] = await Promise.all([
        transaction.get(blockRef),
        transaction.get(ownFollowRef),
        transaction.get(otherFollowRef),
        transaction.get(ownUserRef),
        transaction.get(otherUserRef),
      ]);

      if (existingBlock.exists()) {
        return;
      }

      const block: UserBlock = { blockerId: uid, blockedId: userId, createdAt: new Date() };
      transaction.set(blockRef, block);

      const isFollowing = ownFollow.exists();
      const isFollowedBy = otherFollow.exists();

      if (!isFollowing && !isFollowedBy) {
        return;
      }

      if (isFollowing) {
        transaction.delete(ownFollowRef);
      }

      if (isFollowedBy) {
        transaction.delete(otherFollowRef);
      }

      transaction.update(ownUserRef, toCountsAfterFollowsEnd(ownUser, isFollowing, isFollowedBy));

      // The other user may have deleted their account.
      if (otherUser.exists()) {
        transaction.update(
          otherUserRef,
          toCountsAfterFollowsEnd(otherUser, isFollowedBy, isFollowing),
        );
      }
    });
  };

  /** Follows that the block ended do not come back. Safe to repeat. */
  public unblockUser = async (userId: string): Promise<void> => {
    const blockRef = doc(this.ctx.db, 'blocks', toBlockId(requireUid(this.ctx), userId));

    await runTransaction(this.ctx.db, async (transaction) => {
      const existingBlock = await transaction.get(blockRef);

      if (!existingBlock.exists()) {
        return;
      }

      transaction.delete(blockRef);
    });
  };

  /** Last blocked first. Leaves out people who deleted their account. */
  public getBlockedUsers = async (): Promise<UserSummary[]> => {
    const uid = requireUid(this.ctx);
    const snapshot = await getDocsFromServer(
      query(collection(this.ctx.db, 'blocks'), where('blockerId', '==', uid)),
    );
    const blocks = snapshotsToEntities<UserBlock>(snapshot).sort(
      (blockA, blockB) => blockB.createdAt.getTime() - blockA.createdAt.getTime(),
    );
    return getUserSummaries(
      this.ctx,
      blocks.map((block) => block.blockedId),
    );
  };
}

export default FirestoreSafetyController;
