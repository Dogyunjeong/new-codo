import type { CreateStepRequest, StepDetails } from '@base/shared-types';
import type { EmulatorUser } from './emulatorUser.mts';

export const stepRequest = (
  journeyId: string,
  overrides: Partial<CreateStepRequest> = {},
): CreateStepRequest => ({
  journeyId,
  content: 'Ran five kilometres before breakfast.',
  mediaFiles: [],
  moment: 'up',
  isMilestone: false,
  hashtags: [],
  ...overrides,
});

interface JourneyWithStep {
  journeyId: string;
  step: StepDetails;
}

export const createJourneyWithStep = async (
  user: EmulatorUser,
  { isPrivate = false, ...stepOverrides }: Partial<CreateStepRequest> & { isPrivate?: boolean } = {},
): Promise<JourneyWithStep> => {
  const { journey } = await user.profiles.createJourney({
    title: `Morning runs ${user.uid}`,
    description: 'One run at a time',
    category: 'health',
    isPrivate,
  });
  const step = await user.posts.createStep(stepRequest(journey.id, stepOverrides));

  return { journeyId: journey.id, step };
};
