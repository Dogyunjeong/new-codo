import { collection, getDocsFromServer, query, where } from 'firebase/firestore';
import { MAX_IN_FILTER_VALUES, splitIntoChunks } from './chunks.mts';
import { requireUid, type FirestoreContext } from './FirestoreContext.mts';
import { getHiddenUserIds } from './hiddenUsers.mts';
import { fetchPublicPostPage, toStepPage } from './publicStepPages.mts';
import { compareNewestFirst, toPostPage } from './stepPages.mts';
import { buildStepStories, pickNewestPostPerJourney } from './stepStories.mts';
import type { ProgressPost, StepPage, StepStoryPage } from './types.mts';

interface FollowingPosts {
  /** Newest first: enough for one page and to know of a next one. */
  posts: ProgressPost[];
  hiddenUserIds: Set<string>;
}

const loadFollowingPosts = async (
  ctx: FirestoreContext,
  cursor?: string,
): Promise<FollowingPosts> => {
  const uid = requireUid(ctx);
  const [follows, hiddenUserIds] = await Promise.all([
    getDocsFromServer(query(collection(ctx.db, 'follows'), where('followerId', '==', uid))),
    getHiddenUserIds(ctx),
  ]);
  const followingIds = follows.docs.map((follow) => follow.data().followingId as string);

  // One query takes 30 authors at most, so load a page per group and merge them.
  const postsPerGroup = await Promise.all(
    splitIntoChunks(followingIds, MAX_IN_FILTER_VALUES).map((followingIdChunk) =>
      fetchPublicPostPage(ctx, hiddenUserIds, cursor, where('userId', 'in', followingIdChunk)),
    ),
  );

  return { posts: postsPerGroup.flat().sort(compareNewestFirst), hiddenUserIds };
};

/** Newest public steps of the people the signed-in user follows. */
export const fetchFollowingFeed = async (
  ctx: FirestoreContext,
  cursor?: string,
): Promise<StepPage> => {
  const { posts } = await loadFollowingPosts(ctx, cursor);
  return toStepPage(ctx, posts);
};

/** The following feed with the newest step of each journey in a page. */
export const fetchFollowingStories = async (
  ctx: FirestoreContext,
  cursor?: string,
): Promise<StepStoryPage> => {
  const { posts, hiddenUserIds } = await loadFollowingPosts(ctx, cursor);
  const { posts: pagePosts, nextCursor } = toPostPage(posts);
  const shownPosts = pickNewestPostPerJourney(pagePosts);

  return { stories: await buildStepStories(ctx, shownPosts, hiddenUserIds), nextCursor };
};
