import type { FirestoreContext } from './FirestoreContext.mts';
import { toStepExcerpt } from './stepExcerpts.mts';
import { fetchNextPost, fetchPreviousPost } from './stepNeighbors.mts';
import { buildStepsWithOutcome } from './stepsWithOutcome.mts';
import type { StepWithNeighbors } from './types.mts';
import { loadVisiblePost } from './visiblePosts.mts';

/**
 * One step with what it led to and the steps around it. Null when it no longer exists or its
 * author is hidden by a block. Throws when it is someone else's private step.
 */
export const fetchStepWithNeighbors = async (
  ctx: FirestoreContext,
  stepId: string,
): Promise<StepWithNeighbors | null> => {
  const { post, hiddenUserIds } = await loadVisiblePost(ctx, stepId);

  if (!post) {
    return null;
  }

  const [[step], previousPost, nextPost] = await Promise.all([
    buildStepsWithOutcome(ctx, [post], { hiddenUserIds }),
    fetchPreviousPost(ctx, post),
    fetchNextPost(ctx, post),
  ]);

  return {
    ...step,
    previousStep: previousPost && toStepExcerpt(previousPost, step.author),
    nextStep: nextPost && toStepExcerpt(nextPost, step.author),
  };
};
