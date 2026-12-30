import { doc, getDoc } from 'firebase/firestore';
import { requireUid, type FirestoreContext } from './FirestoreContext.mts';
import { toBlockId, toFollowId } from './relationIds.mts';
import type { UserRelationship } from './types.mts';

/** Whether the signed-in user follows the given one, and who of the two blocks the other. */
export const fetchUserRelationship = async (
  ctx: FirestoreContext,
  userId: string,
): Promise<UserRelationship> => {
  const uid = requireUid(ctx);
  const [following, blockByMe, blockOfMe] = await Promise.all([
    getDoc(doc(ctx.db, 'follows', toFollowId(uid, userId))),
    getDoc(doc(ctx.db, 'blocks', toBlockId(uid, userId))),
    getDoc(doc(ctx.db, 'blocks', toBlockId(userId, uid))),
  ]);

  return {
    userId,
    isFollowing: following.exists(),
    isBlockedByMe: blockByMe.exists(),
    isBlockingMe: blockOfMe.exists(),
  };
};
