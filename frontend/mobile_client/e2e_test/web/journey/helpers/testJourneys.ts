import { randomUUID } from 'node:crypto';
import { writeDocuments } from '../../support/storedDocuments';
import {
  type TestStep as StoredTestStep,
  toJourneyDocument,
  toStepDocument,
} from '../../support/testDocuments';
import type { TestPerson } from '../../support/testPeople';

const HOUR_IN_MS = 60 * 60 * 1000;
const CATEGORY = 'learning';

interface TestStep extends StoredTestStep {
  createdAt: Date;
  likesCount: number;
}

interface TestJourney {
  journeyId: string;
  title: string;
  description: string;
}

interface TestJourneyInput {
  title: string;
  isPrivate?: boolean;
  createdAt?: Date;
  steps?: TestStep[];
}

export const hoursAgo = (hours: number): Date => new Date(Date.now() - hours * HOUR_IN_MS);

export const createTestStep = (content: string, createdAt: Date, likesCount = 0): TestStep => ({
  stepId: randomUUID(),
  content,
  createdAt,
  likesCount,
});

const findNewestStepTime = (steps: TestStep[]): Date | null => {
  if (steps.length === 0) {
    return null;
  }

  return new Date(Math.max(...steps.map(({ createdAt }) => createdAt.getTime())));
};

export const createTestJourney = async (
  owner: TestPerson,
  { title, isPrivate = false, createdAt = hoursAgo(24 * 30), steps = [] }: TestJourneyInput,
): Promise<TestJourney> => {
  const journey = {
    journeyId: randomUUID(),
    title,
    description: `What ${title} is about.`,
    category: CATEGORY,
  };

  await writeDocuments([
    toJourneyDocument({
      ...journey,
      ownerId: owner.userId,
      isPrivate,
      stepsCount: steps.length,
      lastStepAt: findNewestStepTime(steps),
      createdAt,
    }),
    ...steps.map((step) => toStepDocument({ ...step, authorId: owner.userId, journey, isPrivate })),
  ]);
  return journey;
};
