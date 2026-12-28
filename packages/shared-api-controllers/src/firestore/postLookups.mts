import { collection, doc, getDoc, getDocFromServer } from 'firebase/firestore';
import type { FirestoreContext } from './FirestoreContext.mts';
import { snapshotToEntity } from './mappers.mts';
import type { ProgressPost } from './types.mts';

/** An id for a post that is not saved yet. Works without a connection. */
export const createPostId = (ctx: FirestoreContext): string => doc(collection(ctx.db, 'posts')).id;

/** An id for one try to open a post to others. Works without a connection. */
export const createSharingId = (ctx: FirestoreContext): string =>
  doc(collection(ctx.db, 'posts')).id;

export const getStoredPost = async (
  ctx: FirestoreContext,
  postId: string,
): Promise<ProgressPost | null> =>
  snapshotToEntity<ProgressPost>(await getDoc(doc(ctx.db, 'posts', postId)));

/** Never answers from the cache, so it throws when the server cannot be asked. */
export const getPostFromServer = async (
  ctx: FirestoreContext,
  postId: string,
): Promise<ProgressPost | null> =>
  snapshotToEntity<ProgressPost>(await getDocFromServer(doc(ctx.db, 'posts', postId)));
