import type { StepDetails } from '@base/shared-types';
import { patchAsAdmin } from './adminAccess.mts';
import type { EmulatorUser } from './emulatorUser.mts';
import { createJourneyWithStep } from './journeyWithStep.mts';

type StepOptions = Parameters<typeof createJourneyWithStep>[1];

/** Turn a step into one from Woojoolearn. Only the partner server can do that, past the rules. */
export const markAsPartnerStep = (stepId: string, learningLanguage?: string): Promise<void> =>
  patchAsAdmin(`posts/${stepId}`, {
    source: 'woojoolearn',
    learningLanguage: learningLanguage ?? null,
  });

/**
 * A step from Woojoolearn in a journey of its own. Its author can sign in, unlike a real
 * learner, so that they can block people too.
 */
export const createPartnerStep = async (
  author: EmulatorUser,
  { learningLanguage, ...options }: StepOptions & { learningLanguage?: string } = {},
): Promise<StepDetails> => {
  const { step } = await createJourneyWithStep(author, options);
  await markAsPartnerStep(step.id, learningLanguage);
  return step;
};
