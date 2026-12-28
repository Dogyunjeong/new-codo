import type { FirestoreContext } from './FirestoreContext.mts';
import { buildJourneyLineSteps } from './journeyLineSteps.mts';
import { loadVisibleJourneyPosts } from './postQueries.mts';
import { compareFirstStepFirst } from './stepTime.mts';
import type { JourneyLineStep } from './types.mts';

/**
 * Every step of a journey that the reader may see, the first one first. None when its
 * owner is hidden by a block. Throws for someone else's private journey.
 *
 * Only the owner sees who likes a step: that takes one request per liked step.
 */
export const fetchJourneyLine = async (
  ctx: FirestoreContext,
  journeyId: string,
): Promise<JourneyLineStep[]> => {
  const uid = ctx.getCurrentUid();
  const { journey, posts, hiddenUserIds } = await loadVisibleJourneyPosts(ctx, journeyId);

  if (!journey) {
    return [];
  }

  return buildJourneyLineSteps(ctx, [...posts].sort(compareFirstStepFirst), {
    hiddenUserIds,
    postsWithShownLikers: posts.filter(({ userId }) => userId === uid),
    loadedJourneyData: {
      journeys: [journey],
      // The owner gets every step of the journey, so its private ones are all among them.
      ownPrivatePosts: posts.filter(({ isStepPrivate }) => isStepPrivate),
    },
  });
};
