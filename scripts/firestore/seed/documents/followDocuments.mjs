import { people } from '../data/people.mjs';
import { findByKey } from '../findByKey.mjs';
import { toSeedId } from '../seedIds.mjs';

export const buildFollow = (follow, dates) => {
  const followerId = toSeedId(findByKey(people, follow.follower).key);
  const followingId = toSeedId(findByKey(people, follow.following).key);
  return {
    path: `follows/${followerId}_${followingId}`,
    data: { followerId, followingId, createdAt: dates.daysBeforeNow(follow.daysAgo) },
  };
};
