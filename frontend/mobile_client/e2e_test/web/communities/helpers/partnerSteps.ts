import { randomUUID } from 'node:crypto';
import { writeDocuments } from '../../support/storedDocuments';
import { toJourneyDocument, toStepDocument, type TestStep } from '../../support/testDocuments';
import type { TestPerson } from '../../support/testPeople';

// Older than every seeded step, so these never push the seeded ones out of the
// first page of "All" while another test looks at it.
const SHARED_AT = new Date(Date.now() - 500 * 24 * 60 * 60 * 1000);

/** A public journey in "Language learning" with one step from Woojoolearn per language. */
export const createWoojoolearnSteps = async (
  owner: TestPerson,
  learningLanguages: string[],
): Promise<TestStep[]> => {
  const journey = {
    journeyId: randomUUID(),
    title: 'Learning languages',
    category: 'learning',
    community: 'language-learning' as const,
  };
  const steps = learningLanguages.map((learningLanguage) => ({
    stepId: randomUUID(),
    content: `Finished a lesson in ${learningLanguage}, says ${owner.username}.`,
    learningLanguage,
  }));

  await writeDocuments([
    toJourneyDocument({
      ...journey,
      ownerId: owner.userId,
      isPrivate: false,
      stepsCount: steps.length,
      lastStepAt: SHARED_AT,
      createdAt: SHARED_AT,
    }),
    ...steps.map((step) =>
      toStepDocument({
        ...step,
        authorId: owner.userId,
        journey,
        isPrivate: false,
        source: 'woojoolearn',
        createdAt: SHARED_AT,
      }),
    ),
  ]);

  return steps;
};
