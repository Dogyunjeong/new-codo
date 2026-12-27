import { doc } from 'firebase/firestore';
import { getEntityIfReadable, getUsersById } from './documentLookups.mts';
import type { FirestoreContext } from './FirestoreContext.mts';
import { getOwnReactions } from './ownReactions.mts';
import { getPhotoUrls } from './postPhotos.mts';
import { getQuotedUserIds, withoutQuotesOfMissingUsers } from './stepQuotes.mts';
import {
  DEFAULT_JOURNEY_CATEGORY,
  type Journey,
  type ProgressPost,
  type StepDetails,
  type StoredUser,
} from './types.mts';
import { toAuthorDetails } from './userMappers.mts';

const getJourneysById = async (
  ctx: FirestoreContext,
  journeyIds: string[],
): Promise<Map<string, Journey>> => {
  const uniqueJourneyIds = [...new Set(journeyIds)].filter(Boolean);
  const journeys = await Promise.all(
    uniqueJourneyIds.map((journeyId) =>
      getEntityIfReadable<Journey>(doc(ctx.db, 'journeys', journeyId)),
    ),
  );
  const readableJourneys = journeys.filter((journey): journey is Journey => journey !== null);

  return new Map(readableJourneys.map((journey) => [journey.id, journey]));
};

const toStepJourney = (post: ProgressPost, journey: Journey | undefined): StepDetails['journey'] => {
  if (!journey) {
    return null;
  }

  return {
    journeyId: journey.id,
    title: journey.title,
    category: journey.category ?? post.journeyCategory ?? DEFAULT_JOURNEY_CATEGORY,
    stepsCount: journey.stepsCount ?? 0,
  };
};

interface PostSurroundings {
  author: StoredUser | undefined;
  journey: Journey | undefined;
  isLikedByMe: boolean;
  isSavedByMe: boolean;
}

/** One step from documents that are already loaded. */
export const toStepDetails = (
  post: ProgressPost,
  { author, journey, isLikedByMe, isSavedByMe }: PostSurroundings,
): StepDetails => ({
  id: post.id,
  author: toAuthorDetails(post.userId, author),
  journey: toStepJourney(post, journey),
  content: post.content,
  photoUrls: getPhotoUrls(post),
  linkUrl: post.linkUrl,
  hashtags: post.hashtags ?? [],
  moment: post.moment ?? null,
  isMilestone: post.isMilestone ?? false,
  inspiredBy: post.inspiredBy ?? null,
  createdAt: post.createdAt,
  likesCount: post.likesCount ?? 0,
  commentsCount: post.commentsCount ?? 0,
  isLikedByMe,
  isSavedByMe,
});

/**
 * Turn stored posts into the steps the app shows, in the same order. People (authors
 * and quoted ones), journeys, likes and saves are each looked up once for the whole list.
 */
export const buildStepDetails = async (
  ctx: FirestoreContext,
  posts: ProgressPost[],
): Promise<StepDetails[]> => {
  const userIds = [...posts.map((post) => post.userId), ...getQuotedUserIds(posts)];
  const [usersById, journeysById, { likedPostIds, savedPostIds }] = await Promise.all([
    getUsersById(ctx, userIds),
    getJourneysById(ctx, posts.map((post) => post.journeyId)),
    getOwnReactions(ctx, posts.map((post) => post.id)),
  ]);

  return withoutQuotesOfMissingUsers(posts, usersById).map((post) =>
    toStepDetails(post, {
      author: usersById.get(post.userId),
      journey: journeysById.get(post.journeyId),
      isLikedByMe: likedPostIds.has(post.id),
      isSavedByMe: savedPostIds.has(post.id),
    }),
  );
};
