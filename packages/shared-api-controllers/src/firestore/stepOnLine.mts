import type { FirestoreContext } from './FirestoreContext.mts';
import { buildJourneyLineSteps } from './journeyLineSteps.mts';
import { loadVisiblePost } from './postQueries.mts';
import { toStepExcerpt } from './stepExcerpts.mts';
import { fetchNextPost, fetchPreviousPost } from './stepNeighbors.mts';
import type { StepOnLine } from './types.mts';

/**
 * One step with everything around it. Null when it no longer exists or its author is
 * hidden by a block. Throws when it is someone else's private step.
 */
export const fetchStepOnLine = async (
  ctx: FirestoreContext,
  stepId: string,
): Promise<StepOnLine | null> => {
  const { post, hiddenUserIds } = await loadVisiblePost(ctx, stepId);

  if (!post) {
    return null;
  }

  const [[step], previousPost, nextPost] = await Promise.all([
    buildJourneyLineSteps(ctx, [post], { hiddenUserIds, postsWithShownLikers: [post] }),
    fetchPreviousPost(ctx, post),
    fetchNextPost(ctx, post),
  ]);

  return {
    ...step,
    previousStep: previousPost && toStepExcerpt(previousPost, step.author),
    nextStep: nextPost && toStepExcerpt(nextPost, step.author),
  };
};
