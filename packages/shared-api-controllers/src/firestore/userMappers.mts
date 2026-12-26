import type { AuthorDetails, StoredUser, UserProfile, UserSummary } from './types.mts';

/** A missing user is one who deleted their account; their steps can outlive it. */
export const toAuthorDetails = (userId: string, user: StoredUser | undefined): AuthorDetails => ({
  userId,
  displayName: user?.displayName || user?.username || '',
  username: user?.username ?? '',
  avatarUrl: user?.avatarUrl,
});

export const toUserSummary = (user: StoredUser): UserSummary => ({
  ...toAuthorDetails(user.id, user),
  bio: user.bio,
});

export const toUserProfile = (user: StoredUser): UserProfile => ({
  ...toUserSummary(user),
  interests: user.interests ?? [],
  followersCount: user.followersCount ?? 0,
  followingCount: user.followingCount ?? 0,
  journeysCount: user.journeysCount ?? 0,
  stepsCount: user.stepsCount ?? 0,
  createdAt: user.createdAt,
});
