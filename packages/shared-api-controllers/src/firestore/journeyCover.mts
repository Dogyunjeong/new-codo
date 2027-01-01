import { getPhotoUrls } from './postPhotos.mts';
import { compareLatestStepFirst } from './stepTime.mts';
import type { Journey, ProgressPost } from './types.mts';

/** The cover of a journey with these posts: the first photo of the latest step that has one. */
export const getLatestPhotoUrl = (posts: ProgressPost[]): string | undefined =>
  [...posts].sort(compareLatestStepFirst).flatMap(getPhotoUrls)[0];

/** The cover that is left when no step has a photo. Old journeys can have one of their own. */
export const getCoverWithoutPhotosOf = (
  { coverImageUrl }: Journey,
  post: ProgressPost,
): string | undefined => {
  if (coverImageUrl && getPhotoUrls(post).includes(coverImageUrl)) {
    return undefined;
  }

  return coverImageUrl;
};
