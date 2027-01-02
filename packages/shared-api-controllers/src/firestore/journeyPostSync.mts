import { deleteField, doc, where } from 'firebase/firestore';
import type { FirestoreContext } from './FirestoreContext.mts';
import { updateDocuments, type PlannedUpdate } from './onlineWrites.mts';
import { fetchPosts } from './postQueries.mts';
import { isJourneyPrivate, isPostPrivate } from './privacyChecks.mts';
import { findPostsWithPrivateQuote } from './quotedPosts.mts';
import { removeQuotesFrom, removeQuotesOf } from './quoteRemoval.mts';
import { DEFAULT_JOURNEY_CATEGORY, type Journey, type ProgressPost } from './types.mts';

/** Posts are public only while their journey is, so going private hides posts first. */
const orderForPrivacy = (
  journeyUpdate: PlannedUpdate,
  postUpdates: PlannedUpdate[],
  isPrivate: boolean,
): PlannedUpdate[] => {
  if (isPrivate) {
    return [...postUpdates, journeyUpdate];
  }

  return [journeyUpdate, ...postUpdates];
};

/** The private posts that everyone can read once they are saved with their journey. */
const getOpeningPosts = (journey: Journey, posts: ProgressPost[]): ProgressPost[] =>
  posts.filter((post) => post.isPrivate !== false && !isPostPrivate(journey, post));

const planPostUpdates = async (
  ctx: FirestoreContext,
  journey: Journey,
  posts: ProgressPost[],
): Promise<PlannedUpdate[]> => {
  const postsWithPrivateQuote = await findPostsWithPrivateQuote(
    ctx,
    getOpeningPosts(journey, posts),
  );
  const updatedAt = new Date();

  return posts.map((post) => ({
    ref: doc(ctx.db, 'posts', post.id),
    changes: {
      journeyTitle: journey.title,
      // Old journeys can lack one. The rules take that as the default.
      journeyCategory: journey.category ?? DEFAULT_JOURNEY_CATEGORY,
      journeyCommunity: journey.community ?? null,
      isPrivate: isPostPrivate(journey, post),
      ...(postsWithPrivateQuote.has(post.id) && { inspiredBy: deleteField() }),
      updatedAt,
    },
  }));
};

/**
 * A quoted post can become private or be deleted while the posts that quote it are opening.
 * Its author cannot find those quotes yet, so whoever opens the posts looks again afterwards.
 */
const removeQuotesHiddenMeanwhile = async (
  ctx: FirestoreContext,
  openedPosts: ProgressPost[],
): Promise<void> => {
  const postsWithPrivateQuote = await findPostsWithPrivateQuote(ctx, openedPosts);

  await removeQuotesFrom(
    ctx,
    [...postsWithPrivateQuote].map((postId) => doc(ctx.db, 'posts', postId)),
  );
};

/**
 * Save a journey together with the copies its posts hold of its title,
 * category, community and privacy. Every post is written each time, so saving again
 * repairs an earlier save that stopped halfway.
 */
export const updateJourneyAndItsPosts = async (
  ctx: FirestoreContext,
  journey: Journey,
  journeyChanges: Partial<Journey>,
): Promise<void> => {
  const updatedJourney: Journey = { ...journey, ...journeyChanges };
  const isPrivate = isJourneyPrivate(updatedJourney);
  const isOfJourney = [where('userId', '==', journey.userId), where('journeyId', '==', journey.id)];

  const posts = await fetchPosts(ctx, ...isOfJourney);
  const postUpdates = await planPostUpdates(ctx, updatedJourney, posts);
  const journeyUpdate = {
    ref: doc(ctx.db, 'journeys', journey.id),
    changes: { ...journeyChanges },
  };
  await updateDocuments(ctx, orderForPrivacy(journeyUpdate, postUpdates, isPrivate));

  // A step added from another device during the save still has the old privacy.
  const postsWithOldPrivacy = await fetchPosts(
    ctx,
    ...isOfJourney,
    where('isPrivate', '==', !isPrivate),
  );
  const missedPosts = postsWithOldPrivacy.filter(
    (post) => isPostPrivate(updatedJourney, post) === isPrivate,
  );
  await updateDocuments(ctx, await planPostUpdates(ctx, updatedJourney, missedPosts));

  const savedPosts = [...posts, ...missedPosts];

  if (isPrivate) {
    await removeQuotesOf(
      ctx,
      savedPosts.map(({ id }) => id),
    );
    return;
  }

  await removeQuotesHiddenMeanwhile(ctx, getOpeningPosts(updatedJourney, savedPosts));
};
