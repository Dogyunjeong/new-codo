/** What the signed-in user and another person are to each other. */
export interface UserRelationship {
  userId: string;
  isFollowing: boolean;
  /** The signed-in user blocked this person, and can unblock them. */
  isBlockedByMe: boolean;
  /** This person blocked the signed-in user. */
  isBlockingMe: boolean;
}
