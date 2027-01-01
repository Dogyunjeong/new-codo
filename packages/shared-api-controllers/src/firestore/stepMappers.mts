import { getPhotoUrls } from './postPhotos.mts';
import { isJourneyPrivate } from './privacyChecks.mts';
import { getHappenedAt } from './stepTime.mts';
import {
  DEFAULT_JOURNEY_CATEGORY,
  POST_SOURCES,
  type Journey,
  type PostSource,
  type ProgressPost,
  type StepDetails,
  type StepInspiration,
  type StoredUser,
} from './types.mts';
import { getShownName, toAuthorDetails } from './userMappers.mts';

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

/** Undefined also for a partner app that this version has no name for. */
const toPostSource = (storedSource: string | undefined): PostSource | undefined =>
  POST_SOURCES.find((source) => source === storedSource);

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
  source: toPostSource(post.source),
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
