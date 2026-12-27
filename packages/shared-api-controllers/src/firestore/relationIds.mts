/** Document id in `follows`. */
export const toFollowId = (followerId: string, followingId: string): string =>
  `${followerId}_${followingId}`;

/** Document id in `blocks`. */
export const toBlockId = (blockerId: string, blockedId: string): string =>
  `${blockerId}_${blockedId}`;
