export interface UserRelationship {
  userId: string;
  isFollowing: boolean;
  isFollowedBy: boolean;
  /** The signed-in user blocked this person, and can unblock them. */
  isBlockedByMe: boolean;
  /** This person blocked the signed-in user. */
  isBlockingMe: boolean;
  followersCount: number;
  followingCount: number;
}
