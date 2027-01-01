import { doc, getDoc } from 'firebase/firestore';
import type { FirestoreContext } from './FirestoreContext.mts';
import { snapshotToEntity } from './mappers.mts';
import { fetchOwnPrivatePosts } from './ownPrivatePosts.mts';
import type { StoredUser, UserProfile } from './types.mts';
import { toOwnUserProfile, toUserProfile } from './userMappers.mts';

const getStoredUser = async (ctx: FirestoreContext, userId: string): Promise<StoredUser | null> =>
  snapshotToEntity<StoredUser>(await getDoc(doc(ctx.db, 'users', userId)));

const fetchOwnProfile = async (ctx: FirestoreContext, uid: string): Promise<UserProfile | null> => {
  const [user, ownPrivatePosts] = await Promise.all([
    getStoredUser(ctx, uid),
    fetchOwnPrivatePosts(ctx),
  ]);
  return user && toOwnUserProfile(user, ownPrivatePosts);
};

/** Null when the user does not exist. Also works for people hidden by a block. */
export const fetchUserProfile = async (
  ctx: FirestoreContext,
  userId: string,
): Promise<UserProfile | null> => {
  if (userId === ctx.getCurrentUid()) {
    return fetchOwnProfile(ctx, userId);
  }

  const user = await getStoredUser(ctx, userId);
  return user && toUserProfile(user);
};
