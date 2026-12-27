import type { ProgressPost, StepDetails } from '@base/shared-types';
import type { EmulatorUser } from './emulatorUser.mts';

interface StepsToLoad {
  authorId: string;
  journeyId: string;
  stepIds: string[];
  hashtag: string;
}

type LoadedStep = StepDetails | ProgressPost;

/** Other tests fill these with newer or more liked steps, so they may miss a visible one. */
export const CROWDED_STEP_PLACES = ['forYou', 'category', 'exploreSteps', 'oldHomeFeed'];

const loadOneByOne = <T,>(
  stepIds: string[],
  load: (stepId: string) => Promise<T | null>,
): Promise<T[]> =>
  stepIds.reduce<Promise<T[]>>(async (previousSteps, stepId) => {
    const steps = await previousSteps;
    const step = await load(stepId);
    return step ? [...steps, step] : steps;
  }, Promise.resolve([]));

/**
 * What a reader gets in every place that shows steps of any person. The feed of
 * followed people and the reader's own related steps are not among them.
 */
export const loadStepsByPlace = async (
  { feed, posts }: EmulatorUser,
  { authorId, journeyId, stepIds, hashtag }: StepsToLoad,
): Promise<Record<string, LoadedStep[]>> => ({
  // One at a time, to go easy on the emulator.
  searchSteps: (await feed.search(hashtag)).steps,
  saved: await posts.getSavedSteps(),
  stepsByUser: await posts.getStepsByUser(authorId),
  stepsByJourney: await posts.getStepsByJourney(journeyId),
  step: await loadOneByOne(stepIds, posts.getStep),
  oldPost: await loadOneByOne(stepIds, async (stepId) => (await posts.getPost(stepId)).post),
  oldUserPosts: await posts.getUserPosts(authorId),
  oldTimeline: (await feed.getJourneyTimeline(journeyId)).posts,
  oldUserFeed: (await feed.getUserFeed(authorId)).posts,
  oldHashtagFeed: (await feed.getHashtagFeed(hashtag)).posts,
  oldHomeFeed: (await feed.getHomeFeed(1, 50)).posts,
  forYou: (await feed.getForYouFeed()).steps,
  category: (await feed.getCategoryFeed('health')).steps,
  exploreSteps: (await feed.getExplore()).popularSteps,
});
