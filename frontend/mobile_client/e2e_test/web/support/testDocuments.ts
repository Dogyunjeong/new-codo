import type { CommunityId, PostSource } from '@base/shared-types';
import type { DocumentToWrite } from './storedDocuments';

// The documents as the app itself stores them. Each group of tests decides
// which journeys and steps it needs, and builds them from these.

export interface TestStep {
  stepId: string;
  content: string;
}

interface JourneyOfStep {
  journeyId: string;
  title: string;
  category: string;
  community?: CommunityId;
}

interface JourneyToStore extends JourneyOfStep {
  ownerId: string;
  description?: string;
  isPrivate: boolean;
  stepsCount?: number;
  /** Null for a journey without steps */
  lastStepAt: Date | null;
  createdAt: Date;
}

export const toJourneyDocument = ({
  journeyId,
  ownerId,
  title,
  description = '',
  category,
  community,
  isPrivate,
  stepsCount = 0,
  lastStepAt,
  createdAt,
}: JourneyToStore): DocumentToWrite => ({
  path: `journeys/${journeyId}`,
  data: {
    id: journeyId,
    userId: ownerId,
    title,
    titleLower: title.toLowerCase(),
    description,
    category,
    ...(community && { community }),
    isPrivate,
    stepsCount,
    lastStepAt,
    createdAt,
    updatedAt: createdAt,
  },
});

export interface InspiringStep {
  step: TestStep;
  author: { userId: string; username: string };
}

interface StepToStore extends TestStep {
  authorId: string;
  journey?: JourneyOfStep;
  isPrivate: boolean;
  hashtags?: string[];
  likesCount?: number;
  inspiredBy?: InspiringStep;
  /** The partner app the step was shared from */
  source?: PostSource;
  learningLanguage?: string;
  createdAt: Date;
}

const toJourneyFields = ({ journeyId, title, category, community }: JourneyOfStep) => ({
  journeyId,
  journeyTitle: title,
  journeyCategory: category,
  ...(community && { journeyCommunity: community }),
});

/** Steps keep a copy of what they quote. */
const toInspirationFields = ({ step, author }: InspiringStep) => ({
  inspiredFromPostId: step.stepId,
  inspiredBy: {
    stepId: step.stepId,
    authorId: author.userId,
    authorUsername: author.username,
    excerpt: step.content,
  },
});

export const toStepDocument = ({
  stepId,
  authorId,
  journey,
  isPrivate,
  content,
  hashtags = [],
  likesCount = 0,
  inspiredBy,
  source,
  learningLanguage,
  createdAt,
}: StepToStore): DocumentToWrite => ({
  path: `posts/${stepId}`,
  data: {
    id: stepId,
    userId: authorId,
    ...(journey && toJourneyFields(journey)),
    isPrivate,
    content,
    mediaFiles: [],
    hashtags,
    isMilestone: false,
    moment: null,
    ...(inspiredBy && toInspirationFields(inspiredBy)),
    ...(source && { source }),
    ...(learningLanguage && { learningLanguage }),
    likesCount,
    commentsCount: 0,
    happenedAt: createdAt,
    createdAt,
    updatedAt: createdAt,
  },
});

export const getFollowPath = (followerId: string, followedId: string): string =>
  `follows/${followerId}_${followedId}`;

/** Leaves the counts of both people as they are. */
export const toFollowDocument = (followerId: string, followedId: string): DocumentToWrite => ({
  path: getFollowPath(followerId, followedId),
  data: { followerId, followingId: followedId, createdAt: new Date() },
});

export const getBlockPath = (blockerId: string, blockedId: string): string =>
  `blocks/${blockerId}_${blockedId}`;

export const toBlockDocument = (
  blockerId: string,
  blockedId: string,
  createdAt = new Date(),
): DocumentToWrite => ({
  path: getBlockPath(blockerId, blockedId),
  data: { blockerId, blockedId, createdAt },
});

export const toSavedStepDocument = (userId: string, stepId: string): DocumentToWrite => ({
  path: `users/${userId}/savedSteps/${stepId}`,
  data: { stepId, createdAt: new Date() },
});
