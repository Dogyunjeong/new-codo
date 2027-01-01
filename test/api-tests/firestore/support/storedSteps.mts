import type {
  Journey,
  ProgressPost,
} from '../../../../packages/shared-api-controllers/src/firestore/types.mts';
import { server } from './storedDocuments.mts';

const FIRST_DAY = Date.UTC(2026, 0, 1);
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

/** The given number of days after January 1, 2026. */
export const day = (dayNumber: number): Date =>
  new Date(FIRST_DAY + dayNumber * MILLISECONDS_PER_DAY);

/** Everybody who has a profile. */
export const storeUsers = (...userIds: string[]): void =>
  userIds.forEach((id) => {
    server.documents.set(`users/${id}`, { username: id, displayName: `Name of ${id}` });
  });

export const storeJourney = (
  id: string,
  { userId, ...overrides }: Partial<Journey> & { userId: string },
): void => {
  server.documents.set(`journeys/${id}`, {
    userId,
    title: `Title of ${id}`,
    category: 'health',
    isPrivate: false,
    stepsCount: 0,
    lastStepAt: null,
    createdAt: day(0),
    ...overrides,
  });
};

type StoredStep = Partial<ProgressPost> & { userId: string; createdAt: Date };

/** A public step that happened when it was shared, unless the overrides say otherwise. */
export const storeStep = (id: string, { createdAt, ...overrides }: StoredStep): void => {
  server.documents.set(`posts/${id}`, {
    id,
    content: `Words of ${id}`,
    isPrivate: false,
    isStepPrivate: false,
    isMilestone: false,
    moment: null,
    journeyCategory: 'health',
    likesCount: 0,
    commentsCount: 0,
    happenedAt: createdAt,
    createdAt,
    ...overrides,
  });
};

/** A step kept private by itself, in a public journey. */
export const privateStep = { isPrivate: true, isStepPrivate: true };

/** What a step keeps of the one that inspired it. */
export const inspiredBy = (stepId: string, authorId: string): Partial<ProgressPost> => ({
  inspiredFromPostId: stepId,
  inspiredBy: { stepId, authorId, authorUsername: authorId, excerpt: `Words of ${stepId}` },
});

export const storeLikes = (stepId: string, ...userIdsFirstToLast: string[]): void =>
  userIdsFirstToLast.forEach((userId, index) => {
    server.documents.set(`posts/${stepId}/likes/${userId}`, {
      userId,
      postId: stepId,
      createdAt: day(index),
    });
  });

export const storeBlock = (blockerId: string, blockedId: string): void => {
  server.documents.set(`blocks/${blockerId}_${blockedId}`, { blockerId, blockedId });
};
