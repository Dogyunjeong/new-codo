import { randomUUID } from 'node:crypto';
import { type StoredDocument, writeDocuments } from './firebaseEmulatorRequests';
import type { TestPerson } from './testPeople';

const HOUR_IN_MS = 60 * 60 * 1000;
const CATEGORY = 'learning';

export interface TestStep {
  stepId: string;
  content: string;
  createdAt: Date;
  likesCount: number;
}

export interface TestJourney {
  journeyId: string;
  ownerId: string;
  title: string;
  description: string;
  isPrivate: boolean;
  createdAt: Date;
}

export const hoursAgo = (hours: number): Date => new Date(Date.now() - hours * HOUR_IN_MS);

export const createTestStep = (
  content: string,
  createdAt: Date,
  likesCount = 0,
): TestStep => ({
  stepId: randomUUID(),
  content,
  createdAt,
  likesCount,
});

const describeJourney = (journey: TestJourney, steps: TestStep[]): StoredDocument => {
  const stepTimes = steps.map((step) => step.createdAt.getTime());

  return {
    path: `journeys/${journey.journeyId}`,
    data: {
      id: journey.journeyId,
      userId: journey.ownerId,
      title: journey.title,
      titleLower: journey.title.toLowerCase(),
      description: journey.description,
      category: CATEGORY,
      isPrivate: journey.isPrivate,
      stepsCount: steps.length,
      lastStepAt: steps.length > 0 ? new Date(Math.max(...stepTimes)) : null,
      createdAt: journey.createdAt,
      updatedAt: journey.createdAt,
    },
  };
};

const describeStep = (journey: TestJourney, step: TestStep): StoredDocument => ({
  path: `posts/${step.stepId}`,
  data: {
    id: step.stepId,
    userId: journey.ownerId,
    journeyId: journey.journeyId,
    journeyTitle: journey.title,
    journeyCategory: CATEGORY,
    isPrivate: journey.isPrivate,
    content: step.content,
    mediaFiles: [],
    hashtags: [],
    isMilestone: false,
    moment: null,
    likesCount: step.likesCount,
    commentsCount: 0,
    happenedAt: step.createdAt,
    createdAt: step.createdAt,
    updatedAt: step.createdAt,
  },
});

interface TestJourneyInput {
  title: string;
  isPrivate?: boolean;
  createdAt?: Date;
  steps?: TestStep[];
}

export const createTestJourney = async (
  owner: TestPerson,
  { title, isPrivate = false, createdAt = hoursAgo(24 * 30), steps = [] }: TestJourneyInput,
): Promise<TestJourney> => {
  const journey = {
    journeyId: randomUUID(),
    ownerId: owner.userId,
    title,
    description: `What ${title} is about.`,
    isPrivate,
    createdAt,
  };

  await writeDocuments([
    describeJourney(journey, steps),
    ...steps.map((step) => describeStep(journey, step)),
  ]);
  return journey;
};
