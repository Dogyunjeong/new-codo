import { randomUUID } from 'node:crypto';
import type { JourneyCategory } from '@base/shared-types';
import { writeDocuments } from '../../support/storedDocuments';
import { toJourneyDocument, toStepDocument } from '../../support/testDocuments';
import type { TestPerson } from '../../support/testPeople';

const DAY_IN_MS = 24 * 60 * 60 * 1000;
const MINUTE_IN_MS = 60 * 1000;

// Older than every seeded step, so test documents never push the seeded ones
// out of the first page of "All" while another test looks at it.
const NEWEST_STEP_TIME = Date.now() - 500 * DAY_IN_MS;

interface TestJourneyInput {
  owner: TestPerson;
  title: string;
  category: JourneyCategory;
  isPrivate?: boolean;
  /** One step per text, the first one newest */
  stepContents: string[];
  hashtags?: string[];
}

interface TestJourney {
  journeyId: string;
  stepIds: string[];
}

/** A word no other document has, for names, titles and hashtags that a test searches for. */
export const createUniqueWord = (): string => `zz${randomUUID().replaceAll('-', '').slice(0, 10)}`;

export const createTestJourney = async ({
  owner,
  title,
  category,
  isPrivate = false,
  stepContents,
  hashtags,
}: TestJourneyInput): Promise<TestJourney> => {
  const journey = { journeyId: randomUUID(), title, category };
  const newestStepAt = new Date(NEWEST_STEP_TIME);
  const steps = stepContents.map((content, index) => ({
    stepId: randomUUID(),
    content,
    createdAt: new Date(NEWEST_STEP_TIME - index * MINUTE_IN_MS),
  }));

  await writeDocuments([
    toJourneyDocument({
      ...journey,
      ownerId: owner.userId,
      description: 'Made by an end-to-end test.',
      isPrivate,
      stepsCount: steps.length,
      lastStepAt: newestStepAt,
      createdAt: newestStepAt,
    }),
    ...steps.map((step) =>
      toStepDocument({ ...step, authorId: owner.userId, journey, isPrivate, hashtags }),
    ),
  ]);

  return { journeyId: journey.journeyId, stepIds: steps.map(({ stepId }) => stepId) };
};
