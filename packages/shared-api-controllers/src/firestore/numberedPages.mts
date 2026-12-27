import { compareNewestFirst } from './stepPages.mts';
import type { ProgressPost } from './types.mts';

const OWN_WEIGHT = 1_000_000;
const MILESTONE_WEIGHT = 100_000;

/** Page 1 is the first one. */
export const takePage = <T,>(items: T[], page: number, pageSize: number): T[] => {
  const start = (page - 1) * pageSize;
  return items.slice(start, start + pageSize);
};

const getHomeScore = (post: ProgressPost, currentUid: string | null): number => {
  const ownScore = currentUid && post.userId === currentUid ? OWN_WEIGHT : 0;
  const milestoneScore = post.isMilestone ? MILESTONE_WEIGHT : 0;
  const engagement = (post.likesCount ?? 0) * 2 + (post.commentsCount ?? 0);
  return ownScore + milestoneScore + engagement;
};

/** Own posts, then milestones, then likes and comments, then newest. */
export const rankForHome = (posts: ProgressPost[], currentUid: string | null): ProgressPost[] =>
  [...posts].sort(
    (postA, postB) =>
      getHomeScore(postB, currentUid) - getHomeScore(postA, currentUid) ||
      compareNewestFirst(postA, postB),
  );
