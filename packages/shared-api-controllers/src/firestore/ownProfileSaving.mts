import { doc, runTransaction } from 'firebase/firestore';
import { requireUid, type FirestoreContext } from './FirestoreContext.mts';
import { snapshotToEntity } from './mappers.mts';
import { fetchOwnPrivatePosts } from './ownPrivatePosts.mts';
import { toSearchKey } from './searchText.mts';
import type { StoredUser, UpdateOwnProfileRequest, UserProfile } from './types.mts';
import { toOwnUserProfile } from './userMappers.mts';

const toNameChanges = (
  typedName: string | undefined,
): Partial<Pick<StoredUser, 'displayName' | 'displayNameLower'>> => {
  if (typedName === undefined) {
    return {};
  }

  const displayName = typedName.trim();

  if (!displayName) {
    throw new Error('Display name is empty');
  }

  return { displayName, displayNameLower: toSearchKey(displayName) };
};

/** Returns the profile as its owner sees it. Throws when the typed name is empty. */
export const saveOwnProfile = async (
  ctx: FirestoreContext,
  request: UpdateOwnProfileRequest,
): Promise<UserProfile> => {
  const uid = requireUid(ctx);
  const nameChanges = toNameChanges(request.displayName);

  const userRef = doc(ctx.db, 'users', uid);

  // Everything in the result is read before saving, never after it: if such a read
  // failed, the app would delete the new avatar while the profile shows it.
  const ownPrivatePosts = await fetchOwnPrivatePosts(ctx);

  return runTransaction(ctx.db, async (transaction) => {
    const user = snapshotToEntity<StoredUser>(await transaction.get(userRef));

    if (!user) {
      throw new Error('Profile not found');
    }

    const changes = {
      ...nameChanges,
      bio: request.bio.trim(),
      interests: request.interests,
      avatarUrl: request.avatarUrl ?? user.avatarUrl,
      updatedAt: new Date(),
    };
    transaction.update(userRef, changes);

    return toOwnUserProfile({ ...user, ...changes }, ownPrivatePosts);
  });
};
