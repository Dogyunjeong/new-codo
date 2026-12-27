import type { PostUser, Like, Comment, CommentWithDetails, SocialStats } from '../post/PostBasic.type.mts';

// Re-export shared types
export type { Like, Comment, CommentWithDetails, SocialStats };

export interface Follow {
  id: string;
  followerId: string;
  followingId: string;
  createdAt: Date;
}

export interface FollowWithUser extends Follow {
  follower: PostUser;
  following: PostUser;
}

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

// Extended social stats with follow counts
export interface ExtendedSocialStats extends SocialStats {
  followersCount: number;
  followingCount: number;
}