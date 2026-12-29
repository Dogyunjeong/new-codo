import type { FirestoreContext } from './FirestoreContext.mts';
import { buildStepDetails } from './stepDetails.mts';
import { toStepExcerpt } from './stepExcerpts.mts';
import { fetchPublicPostsBefore } from './stepNeighbors.mts';
import { toPostPage } from './stepPages.mts';
import type { ProgressPost, StepStory, StepStoryPage } from './types.mts';

const MAX_JOURNEY_STEPS_PER_STORY = 6;

/** One post per journey, from posts that are sorted newest first. */
export const pickNewestPostPerJourney = (posts: ProgressPost[]): ProgressPost[] =>
  posts.filter(({ journeyId }, index) => {
    const newestIndex = posts.findIndex((post) => post.journeyId === journeyId);

    // Posts from before there were journeys belong to none, so each stands for itself.
    return !journeyId || newestIndex === index;
  });

/** Stored posts with the public steps before each in its journey, in the same order. */
export const buildStepStories = async (
  ctx: FirestoreContext,
  posts: ProgressPost[],
): Promise<StepStory[]> => {
  const [steps, postsBeforeEach] = await Promise.all([
    buildStepDetails(ctx, posts),
    Promise.all(
      posts.map((post) => fetchPublicPostsBefore(ctx, post, MAX_JOURNEY_STEPS_PER_STORY)),
    ),
  ]);

  return steps.map((step, index) => ({
    ...step,
    journeySteps: postsBeforeEach[index].map((post) => toStepExcerpt(post, step.author)),
  }));
};

/** One page with the newest step of each journey in it, from posts sorted newest first. */
export const toStoryPage = async (
  ctx: FirestoreContext,
  posts: ProgressPost[],
): Promise<StepStoryPage> => {
  const { posts: pagePosts, nextCursor } = toPostPage(posts);
  return { stories: await buildStepStories(ctx, pickNewestPostPerJourney(pagePosts)), nextCursor };
};
