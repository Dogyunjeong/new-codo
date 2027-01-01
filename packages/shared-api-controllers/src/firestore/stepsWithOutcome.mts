import type { FirestoreContext } from './FirestoreContext.mts';
import { buildStepDetails } from './stepDetails.mts';
import type { LoadedJourneyData } from './stepJourneys.mts';
import { fetchStepOutcomes, NO_OUTCOME } from './stepOutcomes.mts';
import type { ProgressPost, StepWithOutcome } from './types.mts';

interface StepsWithOutcomeOptions {
  hiddenUserIds: Set<string>;
  loadedJourneyData?: LoadedJourneyData;
}

/** Stored posts as steps with what each of them led to, in the same order. */
export const buildStepsWithOutcome = async (
  ctx: FirestoreContext,
  posts: ProgressPost[],
  { hiddenUserIds, loadedJourneyData }: StepsWithOutcomeOptions,
): Promise<StepWithOutcome[]> => {
  const [steps, outcomesByPostId] = await Promise.all([
    buildStepDetails(ctx, posts, loadedJourneyData),
    fetchStepOutcomes(ctx, posts, hiddenUserIds),
  ]);

  return steps.map((step) => ({
    ...step,
    outcome: outcomesByPostId.get(step.id) ?? NO_OUTCOME,
  }));
};
