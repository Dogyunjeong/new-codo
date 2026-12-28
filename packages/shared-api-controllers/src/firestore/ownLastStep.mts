import { limit, where } from 'firebase/firestore';
import { requireUid, type FirestoreContext } from './FirestoreContext.mts';
import { getHiddenUserIds, toVisiblePosts } from './hiddenUsers.mts';
import { fetchPosts, latestStepsFirst } from './postQueries.mts';
import { buildStepStories } from './stepStories.mts';
import type { StepStory } from './types.mts';

/**
 * The step of the signed-in user that happened last, in any of their journeys. One that was
 * shared later but is about an earlier day does not count. Null without steps.
 */
export const fetchOwnLastStep = async (ctx: FirestoreContext): Promise<StepStory | null> => {
  const uid = requireUid(ctx);
  const [posts, hiddenUserIds] = await Promise.all([
    fetchPosts(ctx, where('userId', '==', uid), ...latestStepsFirst, limit(1)),
    getHiddenUserIds(ctx),
  ]);
  const [story = null] = await buildStepStories(
    ctx,
    toVisiblePosts(posts, hiddenUserIds),
    hiddenUserIds,
  );

  return story;
};
