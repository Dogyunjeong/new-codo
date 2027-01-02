import { PARTNER_APPS, type Journey, type JourneyCategory } from '@base/shared-types';
import type { DocumentData, Timestamp } from 'firebase-admin/firestore';
// By path: the index of that package loads the Firestore SDK for apps.
import { toSearchKey } from '../../../packages/shared-api-controllers/src/firestore/searchText.mts';
import type {
  ProgressPost,
  StoredUser,
} from '../../../packages/shared-api-controllers/src/firestore/types.mts';
import { toCustomJourneyId, toLanguageJourneyId } from './ids.mts';
import { getLanguageName } from './languages.mts';
import type { Learner } from './partnerContext.mts';
import type { ShareRequest } from './shareRequest.mts';

// The documents that sharing writes, in the shape that the app gives its own.

interface NewProfile {
  id: string;
  username: string;
  displayName: string | undefined;
  now: Date;
}

/** Nobody can log in to it, so there is no email and no private account. */
export const toNewProfile = ({ id, username, displayName, now }: NewProfile): StoredUser => ({
  id,
  username,
  isUsernameChosen: false,
  displayName,
  displayNameLower: toSearchKey(displayName ?? username),
  interests: [],
  isPrivate: false,
  followersCount: 0,
  followingCount: 0,
  journeysCount: 0,
  stepsCount: 0,
  createdAt: now,
  updatedAt: now,
});

/** Keeps the name when none is given. */
export const toNameChanges = (
  profile: DocumentData,
  displayName: string | undefined,
  now: Date,
): Partial<StoredUser> => {
  if (displayName === undefined || displayName === profile.displayName) {
    return {};
  }

  return { displayName, displayNameLower: toSearchKey(displayName), updatedAt: now };
};

interface JourneyPlan {
  id: string;
  title: string;
  category: JourneyCategory;
}

/** The journey that a post goes to. Only when it is new does it get this title and category. */
export const planJourney = (
  learner: Learner,
  { journey, learningLanguage }: ShareRequest,
): JourneyPlan =>
  journey
    ? {
        id: toCustomJourneyId(learner, journey.key),
        title: journey.title,
        category: journey.category ?? 'learning',
      }
    : {
        id: toLanguageJourneyId(learner, learningLanguage),
        title: `Learning ${getLanguageName(learningLanguage)}`,
        category: 'learning',
      };

interface NewJourney extends JourneyPlan {
  userId: string;
  now: Date;
}

export const toNewJourney = ({ id, userId, title, category, now }: NewJourney): Journey => ({
  id,
  userId,
  title,
  titleLower: toSearchKey(title),
  category,
  isPrivate: false,
  stepsCount: 0,
  lastStepAt: null,
  createdAt: now,
  updatedAt: now,
});

/** Neither a new journey nor one from before there were communities is in one yet. */
export const withCommunity = (journey: DocumentData, { source }: Learner): DocumentData => ({
  ...journey,
  community: journey.community ?? PARTNER_APPS[source].communityId,
});

/** The clocks of two servers can differ, so a step from before can be later than now. */
export const toLastStepAt = ({ lastStepAt }: DocumentData, now: Date): Date =>
  new Date(Math.max((lastStepAt as Timestamp | null)?.toMillis() ?? 0, now.getTime()));

interface NewPost {
  id: string;
  learner: Learner;
  /** As it is stored, so that the post says the same as all others in it. */
  journey: DocumentData;
  request: ShareRequest;
  now: Date;
}

export const toNewPost = ({ id, learner, journey, request, now }: NewPost): ProgressPost => ({
  id,
  userId: learner.userId,
  journeyId: journey.id,
  journeyTitle: journey.title,
  journeyCategory: journey.category,
  journeyCommunity: journey.community,
  source: learner.source,
  learningLanguage: request.learningLanguage,
  partnerKind: request.kind,
  partnerTags: request.tags?.length ? request.tags : undefined,
  partnerData: request.data,
  content: request.content,
  mediaFiles: [],
  hashtags: [],
  moment: null,
  isMilestone: request.isMilestone ?? false,
  // Every rule and query relies on it: a post in a private journey is private too.
  isPrivate: journey.isPrivate !== false,
  isStepPrivate: false,
  likesCount: 0,
  commentsCount: 0,
  happenedAt: now,
  createdAt: now,
  updatedAt: now,
});
