import type { CommunityId, CreateStepRequest, StepDetails } from '@base/shared-types';
import { daysAgo } from './daysAgo.mts';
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

interface JourneyWithStepRequest extends Partial<CreateStepRequest> {
  isPrivate?: boolean;
  community?: CommunityId;
}

export const createJourneyWithStep = async (
  user: EmulatorUser,
  { isPrivate = false, community, ...stepOverrides }: JourneyWithStepRequest = {},
): Promise<JourneyWithStep> => {
  const { journey } = await user.profiles.createJourney({
    title: `Morning runs ${user.uid}`,
    description: 'One run at a time',
    category: 'health',
    community,
    isPrivate,
  });
  const step = await user.posts.createStep(stepRequest(journey.id, stepOverrides));

  return { journeyId: journey.id, step };
};

interface JourneyWithPrivateStep {
  journeyId: string;
  firstStep: StepDetails;
  privateStep: StepDetails;
  lastStep: StepDetails;
}

/** Three steps in one public journey: a past one, a private one, and one of today. */
export const createJourneyWithPrivateStep = async (
  author: EmulatorUser,
): Promise<JourneyWithPrivateStep> => {
  const { journeyId, step: lastStep } = await createJourneyWithStep(author);
  const privateStep = await author.posts.createStep(
    stepRequest(journeyId, { isPrivate: true, happenedAt: daysAgo(2) }),
  );
  const firstStep = await author.posts.createStep(
    stepRequest(journeyId, { happenedAt: daysAgo(5) }),
  );

  return { journeyId, firstStep, privateStep, lastStep };
};
