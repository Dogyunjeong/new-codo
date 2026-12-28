import { moveCount } from './counts.mts';
import { getCoverWithoutPhotosOf, getLatestPhotoUrl } from './journeyCover.mts';
import { getLastStepAt } from './journeyMappers.mts';
import type { Journey, ProgressPost } from './types.mts';

/** The totals of a journey once it no longer counts a post: deleted, moved away or made private. */
export const toJourneyWithoutPost = (
  journey: Journey,
  removedPost: ProgressPost,
  otherPosts: ProgressPost[],
): Journey => ({
  ...journey,
  stepsCount: moveCount(journey.stepsCount, -1),
  lastStepAt: getLastStepAt(otherPosts),
  coverImageUrl: getLatestPhotoUrl(otherPosts) ?? getCoverWithoutPhotosOf(journey, removedPost),
});
