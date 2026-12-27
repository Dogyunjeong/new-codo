import { deleteField, limit, where, type DocumentSnapshot, type UpdateData } from 'firebase/firestore';
import { lowerCount } from './counts.mts';
import type { FirestoreContext } from './FirestoreContext.mts';
import { fetchPosts, newestPostsFirst } from './postQueries.mts';
import { getPhotoUrls } from './stepDetails.mts';
import type { Journey, ProgressPost } from './types.mts';

/** What a journey still shows once one of its posts is gone. */
export interface RemainingJourneyPosts {
  latestPost: ProgressPost | undefined;
  newestPhotoUrl: string | undefined;
}

const getLatestRemainingPost = async (
  ctx: FirestoreContext,
  { id, userId, journeyId }: ProgressPost,
): Promise<ProgressPost | undefined> => {
  const latestPosts = await fetchPosts(
    ctx,
    where('userId', '==', userId),
    where('journeyId', '==', journeyId),
    ...newestPostsFirst,
    limit(2),
  );
  return latestPosts.find((post) => post.id !== id);
};

/**
 * Firestore cannot search for posts with photos, so this loads the whole journey,
 * but only when the post has photos: without any it cannot hold the cover.
 */
const getNewestRemainingPhotoUrl = async (
  ctx: FirestoreContext,
  removedPost: ProgressPost,
): Promise<string | undefined> => {
  if (getPhotoUrls(removedPost).length === 0) {
    return undefined;
  }

  const posts = await fetchPosts(
    ctx,
    where('userId', '==', removedPost.userId),
    where('journeyId', '==', removedPost.journeyId),
    ...newestPostsFirst,
  );
  return posts.filter((post) => post.id !== removedPost.id).flatMap(getPhotoUrls)[0];
};

/** Queries cannot run inside a transaction, so call this before starting one. */
export const getRemainingJourneyPosts = async (
  ctx: FirestoreContext,
  removedPost: ProgressPost,
): Promise<RemainingJourneyPosts> => {
  const [latestPost, newestPhotoUrl] = await Promise.all([
    getLatestRemainingPost(ctx, removedPost),
    getNewestRemainingPhotoUrl(ctx, removedPost),
  ]);
  return { latestPost, newestPhotoUrl };
};

export const isCoverFromPost = (coverImageUrl: string | undefined, post: ProgressPost): boolean =>
  getPhotoUrls(post).includes(coverImageUrl ?? '');

/** The changes to a journey when one of its posts is deleted or moves to another journey. */
export const toJourneyWithoutPost = (
  journeySnapshot: DocumentSnapshot,
  removedPost: ProgressPost,
  { latestPost, newestPhotoUrl }: RemainingJourneyPosts,
): UpdateData<Journey> => ({
  stepsCount: lowerCount(journeySnapshot, 'stepsCount'),
  lastStepAt: latestPost?.createdAt ?? null,
  updatedAt: new Date(),
  ...(isCoverFromPost(journeySnapshot.data()?.coverImageUrl, removedPost) && {
    coverImageUrl: newestPhotoUrl ?? deleteField(),
  }),
});
