import { collection, getDocsFromServer, query, where } from 'firebase/firestore';
import { MAX_IN_FILTER_VALUES, splitIntoChunks } from './chunks.mts';
import { requireUid, type FirestoreContext } from './FirestoreContext.mts';
import { getHiddenUserIds } from './hiddenUsers.mts';
import { fetchPublicPostPage } from './publicPostPages.mts';
import { compareNewestFirst } from './stepPages.mts';
import { toStoryPage } from './stepStories.mts';
import type { ProgressPost, StepStoryPage } from './types.mts';

/** Newest first: enough for one page and to know of a next one. */
const loadFollowingPosts = async (
  ctx: FirestoreContext,
  cursor?: string,
): Promise<ProgressPost[]> => {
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

  return postsPerGroup.flat().sort(compareNewestFirst);
};

/**
 * The newest public steps of the people the signed-in user follows, one step per journey in a
 * page.
 */
export const fetchFollowingStories = async (
  ctx: FirestoreContext,
  cursor?: string,
): Promise<StepStoryPage> => toStoryPage(ctx, await loadFollowingPosts(ctx, cursor));
