/** The part of a user shown next to the steps and comments they wrote. */
export interface AuthorDetails {
  userId: string;
  displayName: string;
  username: string;
  avatarUrl?: string;
}

/** A user in a list, such as search results, followers or following. */
export interface UserSummary extends AuthorDetails {
  bio?: string;
}

/** A user's public profile page. Never holds the email. */
export interface UserProfile extends UserSummary {
  interests: string[];
  followersCount: number;
  followingCount: number;
  journeysCount: number;
  stepsCount: number;
  createdAt: Date;
}

export interface UpdateOwnProfileRequest {
  displayName: string;
  bio: string;
  interests: string[];
  avatarUrl?: string;
}
