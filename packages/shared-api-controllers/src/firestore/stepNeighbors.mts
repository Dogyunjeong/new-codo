import { limit, startAfter, where, type QueryConstraint } from 'firebase/firestore';
import { getUsersById } from './documentLookups.mts';
import { requireUid, type FirestoreContext } from './FirestoreContext.mts';
import { fetchPosts, firstStepsFirst, latestStepsFirst, onlyPublicPosts } from './postQueries.mts';
import { toStepExcerpt } from './stepExcerpts.mts';
import { getHappenedAt, toHappenedAt } from './stepTime.mts';
import type { ProgressPost, StepNeighbors } from './types.mts';
import { toAuthorDetails } from './userMappers.mts';

/** Between which steps of a journey something stands: by day, then by time of sharing. */
interface PlaceInJourney {
  /** The steps of the journey that the reader may see. */
  journeySteps: QueryConstraint[];
  happenedAt: Date;
  createdAt: Date;
}

/** The nearest one first. */
const fetchPostsBefore = async (
  ctx: FirestoreContext,
  { journeySteps, happenedAt, createdAt }: PlaceInJourney,
  maxCount: number,
): Promise<ProgressPost[]> =>
  fetchPosts(
    ctx,
    ...journeySteps,
    ...latestStepsFirst,
    startAfter(happenedAt, createdAt),
    limit(maxCount),
  );

const fetchPostBefore = async (
  ctx: FirestoreContext,
  place: PlaceInJourney,
): Promise<ProgressPost | null> => {
  const [previousPost = null] = await fetchPostsBefore(ctx, place, 1);
  return previousPost;
};

const fetchPostAfter = async (
  ctx: FirestoreContext,
  { journeySteps, happenedAt, createdAt }: PlaceInJourney,
): Promise<ProgressPost | null> => {
  const [nextPost = null] = await fetchPosts(
    ctx,
    ...journeySteps,
    ...firstStepsFirst,
    startAfter(happenedAt, createdAt),
    limit(1),
  );
  return nextPost;
};

const getPlaceOfPost = (post: ProgressPost, privacyFilter: QueryConstraint): PlaceInJourney => ({
  journeySteps: [privacyFilter, where('journeyId', '==', post.journeyId)],
  happenedAt: getHappenedAt(post),
  createdAt: post.createdAt,
});

/** Among all steps of the journey that the reader may see. */
const getPlaceOfPostForReader = (ctx: FirestoreContext, post: ProgressPost): PlaceInJourney => {
  const isOwnPost = post.userId === ctx.getCurrentUid();
  const privacyFilter = isOwnPost ? where('userId', '==', post.userId) : onlyPublicPosts;

  return getPlaceOfPost(post, privacyFilter);
};

/** The step before a post in its journey. Private ones only in the reader's own journey. */
export const fetchPreviousPost = async (
  ctx: FirestoreContext,
  post: ProgressPost,
): Promise<ProgressPost | null> => {
  // Posts from before there were journeys.
  if (!post.journeyId) {
    return null;
  }

  return fetchPostBefore(ctx, getPlaceOfPostForReader(ctx, post));
};

/**
 * The last public steps before a post in its journey, in the order they happened. Leaves
 * out private ones also for their author.
 */
export const fetchPublicPostsBefore = async (
  ctx: FirestoreContext,
  post: ProgressPost,
  maxCount: number,
): Promise<ProgressPost[]> => {
  if (!post.journeyId) {
    return [];
  }

  const place = getPlaceOfPost(post, onlyPublicPosts);
  const nearestPostsFirst = await fetchPostsBefore(ctx, place, maxCount);

  return [...nearestPostsFirst].reverse();
};

/** The step after a post in its journey. Private ones only in the reader's own journey. */
export const fetchNextPost = async (
  ctx: FirestoreContext,
  post: ProgressPost,
): Promise<ProgressPost | null> => {
  if (!post.journeyId) {
    return null;
  }

  return fetchPostAfter(ctx, getPlaceOfPostForReader(ctx, post));
};

/**
 * The own steps that a new one would stand between, if it was shared now. Without a
 * day it happened today. Throws when the day is still to come.
 */
export const fetchOwnStepsAround = async (
  ctx: FirestoreContext,
  journeyId: string,
  happenedAt?: Date,
): Promise<StepNeighbors> => {
  const uid = requireUid(ctx);
  const now = new Date();
  const place: PlaceInJourney = {
    journeySteps: [where('userId', '==', uid), where('journeyId', '==', journeyId)],
    happenedAt: toHappenedAt(happenedAt, now),
    createdAt: now,
  };
  const [previousPost, nextPost, usersById] = await Promise.all([
    fetchPostBefore(ctx, place),
    fetchPostAfter(ctx, place),
    getUsersById(ctx, [uid]),
  ]);
  const author = toAuthorDetails(uid, usersById.get(uid));

  return {
    previousStep: previousPost && toStepExcerpt(previousPost, author),
    nextStep: nextPost && toStepExcerpt(nextPost, author),
  };
};
