import type { FirestoreContext } from './FirestoreContext.mts';
import { buildStepDetails } from './stepDetails.mts';
import { toStepExcerpt } from './stepExcerpts.mts';
import { fetchPreviousPost } from './stepNeighbors.mts';
import { fetchStepOutcomes, NO_OUTCOME } from './stepOutcomes.mts';
import type { ProgressPost, StepDetails, StepStory } from './types.mts';

/** One post per journey, from posts that are sorted newest first. */
export const pickNewestPostPerJourney = (posts: ProgressPost[]): ProgressPost[] =>
  posts.filter(({ journeyId }, index) => {
    const newestIndex = posts.findIndex((post) => post.journeyId === journeyId);

    // Posts from before there were journeys belong to none, so each stands for itself.
    return !journeyId || newestIndex === index;
  });

/** Also true when nothing says when the journey had its last step. */
export const isLastStepOfJourney = ({
  journey,
  happenedAt,
}: Pick<StepDetails, 'journey' | 'happenedAt'>): boolean => {
  if (!journey?.lastStepAt) {
    return true;
  }

  return happenedAt >= journey.lastStepAt;
};

/** Stored posts with the step before each and what it led to, in the same order. */
export const buildStepStories = async (
  ctx: FirestoreContext,
  posts: ProgressPost[],
  hiddenUserIds: Set<string>,
): Promise<StepStory[]> => {
  const [steps, outcomesByPostId, previousPosts] = await Promise.all([
    buildStepDetails(ctx, posts),
    fetchStepOutcomes(ctx, posts, hiddenUserIds),
    Promise.all(posts.map((post) => fetchPreviousPost(ctx, post))),
  ]);

  return steps.map((step, index) => {
    const previousPost = previousPosts[index];

    return {
      ...step,
      previousStep: previousPost && toStepExcerpt(previousPost, step.author),
      isLastStep: isLastStepOfJourney(step),
      outcome: outcomesByPostId.get(step.id) ?? NO_OUTCOME,
    };
  });
};
