import type {
  AuthorDetails,
  ProgressPost,
  StoredUser,
  UserProfile,
  UserSummary,
} from './types.mts';

/** Old profiles may have only a username. */
export const getShownName = (user: StoredUser): string => user.displayName || user.username || '';

/** A missing user is one who deleted their account; their steps can outlive it. */
export const toAuthorDetails = (userId: string, user: StoredUser | undefined): AuthorDetails => ({
  userId,
  displayName: user ? getShownName(user) : '',
  username: user?.username ?? '',
  avatarUrl: user?.avatarUrl,
});

export const toUserSummary = (user: StoredUser): UserSummary => ({
  ...toAuthorDetails(user.id, user),
  bio: user.bio,
});

/** A profile as everyone else sees it. For the user themselves, use `toOwnUserProfile`. */
export const toUserProfile = (user: StoredUser): UserProfile => ({
  ...toUserSummary(user),
  interests: user.interests ?? [],
  followersCount: user.followersCount ?? 0,
  followingCount: user.followingCount ?? 0,
  journeysCount: user.journeysCount ?? 0,
  stepsCount: user.stepsCount ?? 0,
  createdAt: user.createdAt,
});

/** The stored count is public, so it leaves out the private steps of the user. */
export const toOwnUserProfile = (
  user: StoredUser,
  ownPrivatePosts: ProgressPost[],
): UserProfile => {
  const profile = toUserProfile(user);
  return { ...profile, stepsCount: profile.stepsCount + ownPrivatePosts.length };
};
