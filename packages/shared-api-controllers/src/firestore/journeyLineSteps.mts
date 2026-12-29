import type { FirestoreContext } from './FirestoreContext.mts';
import { buildStepDetails, type LoadedJourneyData } from './stepDetails.mts';
import { fetchStepOutcomes, NO_OUTCOME } from './stepOutcomes.mts';
import type { JourneyLineStep, ProgressPost } from './types.mts';

interface JourneyLineOptions {
  hiddenUserIds: Set<string>;
  loadedJourneyData?: LoadedJourneyData;
}

/** Stored posts as steps on a line, in the same order. */
export const buildJourneyLineSteps = async (
  ctx: FirestoreContext,
  posts: ProgressPost[],
  { hiddenUserIds, loadedJourneyData }: JourneyLineOptions,
): Promise<JourneyLineStep[]> => {
  const [steps, outcomesByPostId] = await Promise.all([
    buildStepDetails(ctx, posts, loadedJourneyData),
    fetchStepOutcomes(ctx, posts, hiddenUserIds),
  ]);

  return steps.map((step) => ({
    ...step,
    outcome: outcomesByPostId.get(step.id) ?? NO_OUTCOME,
  }));
};
