import { deleteField, increment, type UpdateData } from 'firebase/firestore';
import { isCoverFromPost, type RemainingJourneyPosts } from './journeyWithoutPost.mts';
import { getPhotoUrls } from './postPhotos.mts';
import type { Journey, ProgressPost } from './types.mts';

export const STEP_CHANGED_MESSAGE = 'The step changed while saving it';

interface PostToSave {
  post: ProgressPost;
  /** The same post as an earlier try saved it. */
  savedPost: ProgressPost | null;
  /** Null when no earlier try was known before saving, so nothing was looked up. */
  remainingPosts: RemainingJourneyPosts | null;
}

/** The cover is always the newest step photo. */
const getCoverWithPost = (
  journey: Journey,
  { post, savedPost, remainingPosts }: PostToSave,
): UpdateData<Journey>['coverImageUrl'] => {
  const newPhotoUrl = getPhotoUrls(post)[0];

  if (newPhotoUrl) {
    return newPhotoUrl;
  }

  if (!savedPost || !isCoverFromPost(journey.coverImageUrl, savedPost)) {
    return journey.coverImageUrl;
  }

  // An earlier try arrived so late that the photos of the older steps were not looked up.
  if (!remainingPosts) {
    throw new Error(STEP_CHANGED_MESSAGE);
  }

  return remainingPosts.newestPhotoUrl ?? deleteField();
};

/** The changes to a journey when a post is added to it, or saved in it once more. */
export const toJourneyWithPost = (
  journey: Journey,
  postToSave: PostToSave,
): UpdateData<Journey> => {
  const { post, savedPost } = postToSave;
  const isAlreadyInJourney = savedPost?.journeyId === journey.id;

  return {
    ...(!isAlreadyInJourney && { stepsCount: increment(1) }),
    lastStepAt: post.createdAt,
    updatedAt: post.updatedAt,
    coverImageUrl: getCoverWithPost(journey, postToSave),
  };
};
