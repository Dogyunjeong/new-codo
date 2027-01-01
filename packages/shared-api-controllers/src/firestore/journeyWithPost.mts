import { moveCount } from './counts.mts';
import { getCoverWithoutPhotosOf, getLatestPhotoUrl } from './journeyCover.mts';
import { getLastStepAt } from './journeyMappers.mts';
import type { Journey, ProgressPost } from './types.mts';

/**
 * The totals of a journey that counts one more post. The others matter only when one of
 * them is later, so leave them out when the new post is the latest.
 */
export const toJourneyWithNewPost = (
  journey: Journey,
  newPost: ProgressPost,
  otherPosts: ProgressPost[],
): Journey => {
  const posts = [newPost, ...otherPosts];

  return {
    ...journey,
    stepsCount: moveCount(journey.stepsCount, 1),
    lastStepAt: getLastStepAt(posts),
    coverImageUrl: getLatestPhotoUrl(posts) ?? journey.coverImageUrl,
  };
};

/** The totals of a journey once a post that it counts has another date or other photos. */
export const toJourneyWithChangedPost = (
  journey: Journey,
  { before, after }: { before: ProgressPost; after: ProgressPost },
  otherPosts: ProgressPost[],
): Journey => {
  const posts = [after, ...otherPosts];

  return {
    ...journey,
    lastStepAt: getLastStepAt(posts),
    coverImageUrl: getLatestPhotoUrl(posts) ?? getCoverWithoutPhotosOf(journey, before),
  };
};
