import { doc } from 'firebase/firestore';
import { getEntityIfReadable, getUsersById } from './documentLookups.mts';
import type { FirestoreContext } from './FirestoreContext.mts';
import { isJourneyPrivate, withOwnPrivatePosts } from './journeyMappers.mts';
import { fetchOwnPrivatePosts } from './ownPrivatePosts.mts';
import { getOwnReactions } from './ownReactions.mts';
import { getPhotoUrls } from './postPhotos.mts';
import { getReadableQuotedPostIds } from './quotedPosts.mts';
import {
  getQuotedUserIds,
  withoutQuotesOfMissingUsers,
  withoutQuotesOfUnreadablePosts,
} from './stepQuotes.mts';
import { getHappenedAt } from './stepTime.mts';
import {
  DEFAULT_JOURNEY_CATEGORY,
  type Journey,
  type ProgressPost,
  type StepDetails,
  type StepInspiration,
  type StoredUser,
} from './types.mts';
import { getShownName, toAuthorDetails } from './userMappers.mts';

/** What the caller has loaded already, so that nobody asks the server for it again. */
export interface LoadedJourneyData {
  /** As they are stored. Other journeys of the posts are looked up. */
  journeys?: Journey[];
  /** Must hold all own private steps of every own journey among the posts. */
  ownPrivatePosts?: ProgressPost[];
}

const getOwnPrivatePosts = async (
  ctx: FirestoreContext,
  posts: ProgressPost[],
  loadedPrivatePosts: ProgressPost[] | undefined,
): Promise<ProgressPost[]> => {
  if (loadedPrivatePosts) {
    return loadedPrivatePosts;
  }

  const uid = ctx.getCurrentUid();
  const hasOwnPosts = posts.some(({ userId }) => userId === uid);

  return hasOwnPosts ? fetchOwnPrivatePosts(ctx) : [];
};

/** The journeys of the posts by journey id. The own ones also count the own private steps. */
const getJourneysById = async (
  ctx: FirestoreContext,
  posts: ProgressPost[],
  { journeys: loadedJourneys = [], ownPrivatePosts: loadedPrivatePosts }: LoadedJourneyData,
): Promise<Map<string, Journey>> => {
  const loadedJourneyIds = new Set(loadedJourneys.map(({ id }) => id));
  const missingJourneyIds = [...new Set(posts.map(({ journeyId }) => journeyId))].filter(
    (journeyId) => journeyId && !loadedJourneyIds.has(journeyId),
  );
  const [missingJourneys, ownPrivatePosts] = await Promise.all([
    Promise.all(
      missingJourneyIds.map((journeyId) =>
        getEntityIfReadable<Journey>(doc(ctx.db, 'journeys', journeyId)),
      ),
    ),
    getOwnPrivatePosts(ctx, posts, loadedPrivatePosts),
  ]);
  const readableJourneys = [...loadedJourneys, ...missingJourneys].filter(
    (journey): journey is Journey => journey !== null,
  );

  return new Map(
    readableJourneys.map((journey) => [journey.id, withOwnPrivatePosts(journey, ownPrivatePosts)]),
  );
};

const toStepJourney = (
  post: ProgressPost,
  journey: Journey | undefined,
): StepDetails['journey'] => {
  if (!journey) {
    return null;
  }

  return {
    journeyId: journey.id,
    title: journey.title,
    category: journey.category ?? post.journeyCategory ?? DEFAULT_JOURNEY_CATEGORY,
    stepsCount: journey.stepsCount ?? 0,
    lastStepAt: journey.lastStepAt ?? null,
    isPrivate: isJourneyPrivate(journey),
  };
};

const toShownQuote = (
  quote: StepInspiration | undefined,
  quotedAuthor: StoredUser | undefined,
): StepInspiration | null => {
  if (!quote) {
    return null;
  }

  return { ...quote, authorDisplayName: quotedAuthor && getShownName(quotedAuthor) };
};

interface PostSurroundings {
  author: StoredUser | undefined;
  /** Unknown for old quotes, which do not name their author by id. */
  quotedAuthor?: StoredUser;
  /** For an own step, with the own private steps counted. */
  journey: Journey | undefined;
  isLikedByMe: boolean;
  isSavedByMe: boolean;
}

/** One step from documents that are already loaded. */
export const toStepDetails = (
  post: ProgressPost,
  { author, quotedAuthor, journey, isLikedByMe, isSavedByMe }: PostSurroundings,
): StepDetails => ({
  id: post.id,
  author: toAuthorDetails(post.userId, author),
  journey: toStepJourney(post, journey),
  isPrivate: post.isStepPrivate ?? false,
  content: post.content,
  photoUrls: getPhotoUrls(post),
  linkUrl: post.linkUrl,
  hashtags: post.hashtags ?? [],
  moment: post.moment ?? null,
  isMilestone: post.isMilestone ?? false,
  inspiredBy: toShownQuote(post.inspiredBy, quotedAuthor),
  happenedAt: getHappenedAt(post),
  createdAt: post.createdAt,
  likesCount: post.likesCount ?? 0,
  commentsCount: post.commentsCount ?? 0,
  isLikedByMe,
  isSavedByMe,
});

/**
 * Turn stored posts into the steps the app shows, in the same order. People (authors and
 * quoted ones), journeys, quoted posts, likes and saves are each looked up once for the
 * whole list, unless the caller has loaded them already.
 */
export const buildStepDetails = async (
  ctx: FirestoreContext,
  posts: ProgressPost[],
  loadedJourneyData: LoadedJourneyData = {},
): Promise<StepDetails[]> => {
  const userIds = [...posts.map(({ userId }) => userId), ...getQuotedUserIds(posts)];
  const [usersById, journeysById, readableQuotedPostIds, { likedPostIds, savedPostIds }] =
    await Promise.all([
      getUsersById(ctx, userIds),
      getJourneysById(ctx, posts, loadedJourneyData),
      getReadableQuotedPostIds(ctx, posts),
      getOwnReactions(
        ctx,
        posts.map(({ id }) => id),
      ),
    ]);
  const postsWithShownQuotes = withoutQuotesOfUnreadablePosts(
    withoutQuotesOfMissingUsers(posts, usersById),
    (postId) => readableQuotedPostIds.has(postId),
  );

  return postsWithShownQuotes.map((post) =>
    toStepDetails(post, {
      author: usersById.get(post.userId),
      quotedAuthor: usersById.get(post.inspiredBy?.authorId ?? ''),
      journey: journeysById.get(post.journeyId),
      isLikedByMe: likedPostIds.has(post.id),
      isSavedByMe: savedPostIds.has(post.id),
    }),
  );
};
