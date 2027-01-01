import type { FirestoreContext } from './FirestoreContext.mts';
import { buildStepsWithOutcome } from './stepsWithOutcome.mts';
import { compareFirstStepFirst } from './stepTime.mts';
import type { StepWithOutcome } from './types.mts';
import { loadVisibleJourneyPosts } from './visiblePosts.mts';

/**
 * Every step of a journey that the reader may see, the first one first. None when its
 * owner is hidden by a block. Throws for someone else's private journey.
 */
export const fetchJourneySteps = async (
  ctx: FirestoreContext,
  journeyId: string,
): Promise<StepWithOutcome[]> => {
  const { journey, posts, hiddenUserIds } = await loadVisibleJourneyPosts(ctx, journeyId);

  if (!journey) {
    return [];
  }

  return buildStepsWithOutcome(ctx, [...posts].sort(compareFirstStepFirst), {
    hiddenUserIds,
    loadedJourneyData: {
      journeys: [journey],
      // The owner gets every step of the journey, so its private ones are all among them.
      ownPrivatePosts: posts.filter(({ isStepPrivate }) => isStepPrivate),
    },
  });
};
