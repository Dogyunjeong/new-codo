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
import { requireUid, type FirestoreContext } from './FirestoreContext.mts';
import { snapshotsToEntities } from './mappers.mts';
import { toBlockId, toFollowId } from './relationIds.mts';
import type { UserBlock, UserSummary } from './types.mts';

/** One side's counts after the follows between two people have ended. */
const toCountsAfterFollowsEnd = (
  user: DocumentSnapshot,
  isFollowingOther: boolean,
  isFollowedByOther: boolean,
): { followingCount?: number; followersCount?: number } => ({
  ...(isFollowingOther && { followingCount: lowerCount(user, 'followingCount') }),
  ...(isFollowedByOther && { followersCount: lowerCount(user, 'followersCount') }),
});

/** Also ends the follows between the two, both ways. Safe to repeat. */
export const addBlock = async (ctx: FirestoreContext, userId: string): Promise<void> => {
  const uid = requireUid(ctx);

  if (uid === userId) {
    throw new Error('Cannot block yourself');
  }

  const blockRef = doc(ctx.db, 'blocks', toBlockId(uid, userId));
  const ownFollowRef = doc(ctx.db, 'follows', toFollowId(uid, userId));
  const otherFollowRef = doc(ctx.db, 'follows', toFollowId(userId, uid));
  const ownUserRef = doc(ctx.db, 'users', uid);
  const otherUserRef = doc(ctx.db, 'users', userId);

  await runTransaction(ctx.db, async (transaction) => {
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
export const removeBlock = async (ctx: FirestoreContext, userId: string): Promise<void> => {
  const blockRef = doc(ctx.db, 'blocks', toBlockId(requireUid(ctx), userId));

  await runTransaction(ctx.db, async (transaction) => {
    const existingBlock = await transaction.get(blockRef);

    if (!existingBlock.exists()) {
      return;
    }

    transaction.delete(blockRef);
  });
};

/** Last blocked first. Leaves out people who deleted their account. */
export const fetchBlockedUsers = async (ctx: FirestoreContext): Promise<UserSummary[]> => {
  const snapshot = await getDocsFromServer(
    query(collection(ctx.db, 'blocks'), where('blockerId', '==', requireUid(ctx))),
  );
  const blocks = snapshotsToEntities<UserBlock>(snapshot).sort(
    (blockA, blockB) => blockB.createdAt.getTime() - blockA.createdAt.getTime(),
  );
  return getUserSummaries(
    ctx,
    blocks.map((block) => block.blockedId),
  );
};
