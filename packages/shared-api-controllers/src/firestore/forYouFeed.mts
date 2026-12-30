import { doc, getDoc } from 'firebase/firestore';
import type { FirestoreContext } from './FirestoreContext.mts';
import { getHiddenUserIds } from './hiddenUsers.mts';
import { fetchPublicPostPage } from './publicPostPages.mts';
import { toPostPage } from './stepPages.mts';
import { buildStepStories, pickNewestPostPerJourney } from './stepStories.mts';
import type { ProgressPost, StepStoryPage } from './types.mts';

const getOwnInterests = async (ctx: FirestoreContext): Promise<string[]> => {
  const uid = ctx.getCurrentUid();

  if (!uid) {
    return [];
  }

  const user = await getDoc(doc(ctx.db, 'users', uid));
  return (user.data()?.interests as string[] | undefined) ?? [];
};

const putInterestsFirst = (posts: ProgressPost[], interests: string[]): ProgressPost[] => {
  const isInteresting = (post: ProgressPost): boolean => interests.includes(post.journeyCategory);
  return [...posts.filter(isInteresting), ...posts.filter((post) => !isInteresting(post))];
};

/**
 * The newest public step of each journey in a page. Within a page, the user's interests come
 * first.
 */
export const fetchForYouStories = async (
  ctx: FirestoreContext,
  cursor?: string,
): Promise<StepStoryPage> => {
  const [hiddenUserIds, interests] = await Promise.all([
    getHiddenUserIds(ctx),
    getOwnInterests(ctx),
  ]);
  const { posts, nextCursor } = toPostPage(await fetchPublicPostPage(ctx, hiddenUserIds, cursor));
  const shownPosts = putInterestsFirst(pickNewestPostPerJourney(posts), interests);

  return { stories: await buildStepStories(ctx, shownPosts), nextCursor };
};
