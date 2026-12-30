import { randomUUID } from 'node:crypto';
import { writeDocuments } from '../../support/storedDocuments';
import {
  type TestStep,
  toJourneyDocument,
  toSavedStepDocument,
  toStepDocument,
} from '../../support/testDocuments';
import type { TestPerson } from '../../support/testPeople';

const MINUTE_IN_MS = 60 * 1000;

interface TestJourney {
  journeyId: string;
  title: string;
  category: string;
}

interface JourneyOptions {
  title: string;
  category?: string;
  /** Public steps show up in every feed of the shared emulators, so private is the default. */
  isPrivate?: boolean;
  createdMinutesAgo?: number;
  /** Null for a journey without steps */
  lastStepMinutesAgo?: number | null;
  stepsCount?: number;
}

const minutesAgo = (minutes: number): Date => new Date(Date.now() - minutes * MINUTE_IN_MS);

export const createTestJourney = async (
  owner: TestPerson,
  {
    title,
    category = 'learning',
    isPrivate = true,
    createdMinutesAgo = 500,
    lastStepMinutesAgo = null,
    stepsCount = 0,
  }: JourneyOptions,
): Promise<TestJourney> => {
  const journey = { journeyId: randomUUID(), title, category };

  await writeDocuments([
    toJourneyDocument({
      ...journey,
      ownerId: owner.userId,
      isPrivate,
      stepsCount,
      lastStepAt: lastStepMinutesAgo === null ? null : minutesAgo(lastStepMinutesAgo),
      createdAt: minutesAgo(createdMinutesAgo),
    }),
  ]);

  return journey;
};

/** Public by default, so that somebody else can be inspired by it. */
export const createTestStep = async (
  author: TestPerson,
  journey: TestJourney,
  {
    content,
    hashtags,
    isPrivate = false,
  }: { content: string; hashtags?: string[]; isPrivate?: boolean },
): Promise<TestStep> => {
  const stepId = randomUUID();

  await writeDocuments([
    toStepDocument({
      stepId,
      authorId: author.userId,
      journey,
      isPrivate,
      content,
      hashtags,
      createdAt: minutesAgo(30),
    }),
  ]);

  return { stepId, content };
};

export const saveStepForLater = (person: TestPerson, { stepId }: TestStep): Promise<void> =>
  writeDocuments([toSavedStepDocument(person.userId, stepId)]);
