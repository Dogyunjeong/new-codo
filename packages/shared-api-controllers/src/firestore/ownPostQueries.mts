import { collection, doc, getDocsFromServer, orderBy, query, where } from 'firebase/firestore';
import { getEntityIfReadable } from './documentLookups.mts';
import { requireUid, type FirestoreContext } from './FirestoreContext.mts';
import { getHiddenUserIds, toVisiblePosts } from './hiddenUsers.mts';
import { fetchPosts } from './postQueries.mts';
import { compareNewestFirst } from './stepPages.mts';
import type { ProgressPost } from './types.mts';

/**
 * The posts the signed-in user saved, last saved first. Leaves out posts that
 * were since deleted or made private, and those of people hidden by a block.
 */
export const fetchSavedPosts = async (ctx: FirestoreContext): Promise<ProgressPost[]> => {
  const uid = requireUid(ctx);
  const savedSteps = await getDocsFromServer(
    query(collection(ctx.db, 'users', uid, 'savedSteps'), orderBy('createdAt', 'desc')),
  );
  const [posts, hiddenUserIds] = await Promise.all([
    Promise.all(
      savedSteps.docs.map((savedStep) =>
        getEntityIfReadable<ProgressPost>(doc(ctx.db, 'posts', savedStep.id)),
      ),
    ),
    getHiddenUserIds(ctx),
  ]);
  const readablePosts = posts.filter((post): post is ProgressPost => post !== null);

  return toVisiblePosts(readablePosts, hiddenUserIds);
};

/** The signed-in user's own posts that were inspired by another one, newest first. */
export const fetchOwnInspiredPosts = async (ctx: FirestoreContext): Promise<ProgressPost[]> => {
  const [posts, hiddenUserIds] = await Promise.all([
    fetchPosts(ctx, where('userId', '==', requireUid(ctx)), where('inspiredFromPostId', '>', '')),
    getHiddenUserIds(ctx),
  ]);

  return toVisiblePosts(posts, hiddenUserIds).sort(compareNewestFirst);
};
