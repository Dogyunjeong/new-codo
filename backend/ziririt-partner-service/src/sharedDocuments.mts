import type { Journey, ShareMilestoneRequest } from '@base/shared-types';
import type { DocumentData, Timestamp } from 'firebase-admin/firestore';
// By path: the index of that package loads the Firestore SDK for apps.
import { toSearchKey } from '../../../packages/shared-api-controllers/src/firestore/searchText.mts';
import type {
  ProgressPost,
  StoredUser,
} from '../../../packages/shared-api-controllers/src/firestore/types.mts';
import { getLanguageName } from './languages.mts';
import type { Learner } from './partnerContext.mts';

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

interface NewJourney {
  id: string;
  userId: string;
  learningLanguage: string;
  now: Date;
}

export const toNewJourney = ({ id, userId, learningLanguage, now }: NewJourney): Journey => {
  const title = `Learning ${getLanguageName(learningLanguage)}`;

  return {
    id,
    userId,
    title,
    titleLower: toSearchKey(title),
    category: 'learning',
    isPrivate: false,
    stepsCount: 0,
    lastStepAt: null,
    createdAt: now,
    updatedAt: now,
  };
};

/** The clocks of two servers can differ, so a step from before can be later than now. */
export const toLastStepAt = ({ lastStepAt }: DocumentData, now: Date): Date =>
  new Date(Math.max((lastStepAt as Timestamp | null)?.toMillis() ?? 0, now.getTime()));

interface NewPost {
  id: string;
  learner: Learner;
  journey: DocumentData;
  request: ShareMilestoneRequest;
  now: Date;
}

export const toNewPost = ({ id, learner, journey, request, now }: NewPost): ProgressPost => ({
  id,
  userId: learner.userId,
  journeyId: journey.id,
  journeyTitle: journey.title,
  journeyCategory: journey.category,
  source: learner.source,
  learningLanguage: request.learningLanguage,
  content: request.content,
  mediaFiles: [],
  hashtags: [],
  moment: null,
  isMilestone: true,
  // Every rule and query relies on it: a post in a private journey is private too.
  isPrivate: journey.isPrivate !== false,
  isStepPrivate: false,
  likesCount: 0,
  commentsCount: 0,
  happenedAt: now,
  createdAt: now,
  updatedAt: now,
});
