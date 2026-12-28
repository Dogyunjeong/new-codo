import { doc, getDoc } from 'firebase/firestore';
import type { FirestoreContext } from './FirestoreContext.mts';
import { getHiddenUserIds } from './hiddenUsers.mts';
import { fetchPublicPostPage } from './publicStepPages.mts';
import { buildStepDetails } from './stepDetails.mts';
import { toPostPage } from './stepPages.mts';
import { buildStepStories, pickNewestPostPerJourney } from './stepStories.mts';
import type { ProgressPost, StepPage, StepStoryPage } from './types.mts';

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

interface ForYouPage {
  /** Newest first. */
  posts: ProgressPost[];
  nextCursor: string | null;
  interests: string[];
  hiddenUserIds: Set<string>;
}

const loadForYouPage = async (ctx: FirestoreContext, cursor?: string): Promise<ForYouPage> => {
  const [hiddenUserIds, interests] = await Promise.all([
    getHiddenUserIds(ctx),
    getOwnInterests(ctx),
  ]);
  const posts = await fetchPublicPostPage(ctx, hiddenUserIds, cursor);

  return { ...toPostPage(posts), interests, hiddenUserIds };
};

/** Newest public steps; within a page, the user's interests come first. */
export const fetchForYouFeed = async (
  ctx: FirestoreContext,
  cursor?: string,
): Promise<StepPage> => {
  const { posts, nextCursor, interests } = await loadForYouPage(ctx, cursor);
  return { steps: await buildStepDetails(ctx, putInterestsFirst(posts, interests)), nextCursor };
};

/** The for-you feed with the newest step of each journey in a page. */
export const fetchForYouStories = async (
  ctx: FirestoreContext,
  cursor?: string,
): Promise<StepStoryPage> => {
  const { posts, nextCursor, interests, hiddenUserIds } = await loadForYouPage(ctx, cursor);
  const shownPosts = putInterestsFirst(pickNewestPostPerJourney(posts), interests);

  return { stories: await buildStepStories(ctx, shownPosts, hiddenUserIds), nextCursor };
};
