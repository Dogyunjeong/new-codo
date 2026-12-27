import { collection, getDocsFromServer, runTransaction, doc } from 'firebase/firestore';
import { MAX_BATCH_WRITES, runInSequence, splitIntoChunks } from './chunks.mts';
import { lowerCount } from './counts.mts';
import type { FirestoreContext } from './FirestoreContext.mts';
import { commitWrites } from './onlineWrites.mts';
import { deleteStoredPhotos } from './storedPhotos.mts';
import type { ProgressPost } from './types.mts';

/** Firestore keeps subcollections when their document is deleted, so clear them first. */
export const deleteCommentsAndLikes = async (
  ctx: FirestoreContext,
  postId: string,
): Promise<void> => {
  const [comments, likes] = await Promise.all([
    getDocsFromServer(collection(ctx.db, 'posts', postId, 'comments')),
    getDocsFromServer(collection(ctx.db, 'posts', postId, 'likes')),
  ]);

  await runInSequence(
    splitIntoChunks([...comments.docs, ...likes.docs], MAX_BATCH_WRITES),
    (documents) =>
      commitWrites(ctx, (transaction) => {
        documents.forEach((document) => transaction.delete(document.ref));
      }),
  );
};

/** Delete the photo files of posts that are already gone. */
export const deletePhotoFiles = async (
  ctx: FirestoreContext,
  posts: ProgressPost[],
): Promise<void> => {
  await deleteStoredPhotos(ctx, posts.flatMap((post) => post.mediaFiles ?? []));
};

/** Delete all given posts of one user and lower that user's step count to match. */
export const deletePostsOfUser = async (
  ctx: FirestoreContext,
  userId: string,
  posts: ProgressPost[],
): Promise<void> => {
  await Promise.all(posts.map((post) => deleteCommentsAndLikes(ctx, post.id)));

  const userRef = doc(ctx.db, 'users', userId);

  await runInSequence(splitIntoChunks(posts, MAX_BATCH_WRITES), async (postChunk) => {
    await runTransaction(ctx.db, async (transaction) => {
      const user = await transaction.get(userRef);

      postChunk.forEach((post) => transaction.delete(doc(ctx.db, 'posts', post.id)));
      transaction.update(userRef, {
        stepsCount: lowerCount(user, 'stepsCount', postChunk.length),
      });
    });
  });

  await deletePhotoFiles(ctx, posts);
};
