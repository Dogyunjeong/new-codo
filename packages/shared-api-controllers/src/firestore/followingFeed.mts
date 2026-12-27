import { collection, getDocsFromServer, query, where } from 'firebase/firestore';
import { MAX_IN_FILTER_VALUES, splitIntoChunks } from './chunks.mts';
import { requireUid, type FirestoreContext } from './FirestoreContext.mts';
import { getHiddenUserIds } from './hiddenUsers.mts';
import { fetchPublicPostPage, toStepPage } from './publicStepPages.mts';
import { compareNewestFirst } from './stepPages.mts';
import type { StepPage } from './types.mts';

/** Newest public steps of the people the signed-in user follows. */
export const fetchFollowingFeed = async (
  ctx: FirestoreContext,
  cursor?: string,
): Promise<StepPage> => {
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

  return toStepPage(ctx, postsPerGroup.flat().sort(compareNewestFirst));
};
