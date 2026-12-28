import { doc, getDocFromServer, where } from 'firebase/firestore';
import type { FirestoreContext } from './FirestoreContext.mts';
import { snapshotToEntity } from './mappers.mts';
import { fetchPosts } from './postQueries.mts';
import { isSameVersion, StepChangedError } from './stepChangedError.mts';
import type { Journey, ProgressPost } from './types.mts';

/**
 * Whether the totals of its journey and its author include a post. Everyone can read
 * those, so they leave out the steps that their author keeps private.
 */
export const isCountedPost = (post: ProgressPost): boolean => post.isStepPrivate !== true;

export interface OtherCountedPosts {
  /** The journey right before the posts were loaded. */
  journey: Journey | null;
  posts: ProgressPost[];
}

/**
 * The counted posts of a journey, except for one. Queries cannot run inside a
 * transaction, so call this before starting one.
 */
export const loadOtherCountedPosts = async (
  ctx: FirestoreContext,
  { id, userId, journeyId }: Pick<ProgressPost, 'id' | 'userId' | 'journeyId'>,
): Promise<OtherCountedPosts> => {
  // Posts from before there were journeys.
  if (!journeyId) {
    return { journey: null, posts: [] };
  }

  // The journey first: `requireCurrentPosts` then notices whatever changes from here on.
  const journey = snapshotToEntity<Journey>(
    await getDocFromServer(doc(ctx.db, 'journeys', journeyId)),
  );
  const posts = await fetchPosts(
    ctx,
    where('userId', '==', userId),
    where('journeyId', '==', journeyId),
  );

  return { journey, posts: posts.filter((post) => post.id !== id && isCountedPost(post)) };
};

/**
 * The posts, if they are still the counted ones of the journey. Without this, the photo of
 * a step that became private a moment ago could become the cover again.
 */
export const requireCurrentPosts = (
  journey: Journey,
  otherPosts: OtherCountedPosts | null,
): ProgressPost[] => {
  if (!otherPosts || !isSameVersion(journey, otherPosts.journey)) {
    throw new StepChangedError();
  }

  return otherPosts.posts;
};
