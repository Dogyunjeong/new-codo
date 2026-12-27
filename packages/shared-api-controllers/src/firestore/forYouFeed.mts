import { doc, getDoc } from 'firebase/firestore';
import type { FirestoreContext } from './FirestoreContext.mts';
import { getHiddenUserIds } from './hiddenUsers.mts';
import { fetchPublicPostPage } from './publicStepPages.mts';
import { buildStepDetails } from './stepDetails.mts';
import { toPostPage } from './stepPages.mts';
import type { ProgressPost, StepPage } from './types.mts';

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

/** Newest public steps; within a page, the user's interests come first. */
export const fetchForYouFeed = async (ctx: FirestoreContext, cursor?: string): Promise<StepPage> => {
  const [hiddenUserIds, interests] = await Promise.all([
    getHiddenUserIds(ctx),
    getOwnInterests(ctx),
  ]);
  const posts = await fetchPublicPostPage(ctx, hiddenUserIds, cursor);
  const { posts: pagePosts, nextCursor } = toPostPage(posts);

  return {
    steps: await buildStepDetails(ctx, putInterestsFirst(pagePosts, interests)),
    nextCursor,
  };
};
