import { seededPeople } from '../../support/seededPeople';
import { incrementCounts, writeDocuments } from '../../support/storedDocuments';
import { type TestStep, toStepDocument } from '../../support/testDocuments';
import type { TestPerson } from '../../support/testPeople';

/** A public step without a journey. Each person can have one. */
export const createTestStep = async ({ userId, displayName }: TestPerson): Promise<TestStep> => {
  const step = { stepId: `step-of-${userId}`, content: `A step by ${displayName}.` };

  await writeDocuments([
    toStepDocument({ ...step, authorId: userId, isPrivate: false, createdAt: new Date() }),
  ]);
  return step;
};

/** A new step in a seeded journey of Sofia's. As when the app writes one, the counts go up. */
export const createStepOfSofia = async (step: TestStep): Promise<void> => {
  const { userId } = seededPeople.sofia;
  const journey = {
    journeyId: 'demoseed-running-after-surgery',
    title: 'Running again after knee surgery',
    category: 'health',
  };

  await writeDocuments([
    toStepDocument({ ...step, authorId: userId, journey, isPrivate: false, createdAt: new Date() }),
  ]);
  await incrementCounts([`users/${userId}`, `journeys/${journey.journeyId}`], 'stepsCount');
};
