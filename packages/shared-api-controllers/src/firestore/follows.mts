import {
  collection,
  doc,
  getDocsFromServer,
  increment,
  query,
  runTransaction,
  where,
} from 'firebase/firestore';
import { getUserSummaries } from './documentLookups.mts';
import { requireUid, type FirestoreContext } from './FirestoreContext.mts';
import { getHiddenUserIds } from './hiddenUsers.mts';
import { toFollowId } from './relationIds.mts';
import type { UserSummary } from './types.mts';

const getVisibleUserSummaries = async (
  ctx: FirestoreContext,
  userIds: string[],
): Promise<UserSummary[]> => {
  const hiddenUserIds = await getHiddenUserIds(ctx);
  return getUserSummaries(
    ctx,
    userIds.filter((userId) => !hiddenUserIds.has(userId)),
  );
};

/** Leaves out people hidden by a block, as does `fetchFollowing`. */
export const fetchFollowers = async (
  ctx: FirestoreContext,
  userId: string,
): Promise<UserSummary[]> => {
  const follows = await getDocsFromServer(
    query(collection(ctx.db, 'follows'), where('followingId', '==', userId)),
  );
  return getVisibleUserSummaries(
    ctx,
    follows.docs.map((follow) => follow.data().followerId as string),
  );
};

export const fetchFollowing = async (
  ctx: FirestoreContext,
  userId: string,
): Promise<UserSummary[]> => {
  const follows = await getDocsFromServer(
    query(collection(ctx.db, 'follows'), where('followerId', '==', userId)),
  );
  return getVisibleUserSummaries(
    ctx,
    follows.docs.map((follow) => follow.data().followingId as string),
  );
};

/** Safe to repeat: the counts move only when the follow really changes. */
export const addFollow = async (ctx: FirestoreContext, followingId: string): Promise<void> => {
  const uid = requireUid(ctx);

  if (uid === followingId) {
    throw new Error('Cannot follow yourself');
  }

  const followRef = doc(ctx.db, 'follows', toFollowId(uid, followingId));

  await runTransaction(ctx.db, async (transaction) => {
    const existingFollow = await transaction.get(followRef);

    if (existingFollow.exists()) {
      return;
    }

    transaction.set(followRef, { followerId: uid, followingId, createdAt: new Date() });
    transaction.update(doc(ctx.db, 'users', uid), { followingCount: increment(1) });
    transaction.update(doc(ctx.db, 'users', followingId), { followersCount: increment(1) });
  });
};
