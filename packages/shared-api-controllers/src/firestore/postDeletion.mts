import { collection, doc, getDocsFromServer } from 'firebase/firestore';
import { MAX_BATCH_WRITES, runFewAtOnce, runInSequence, splitIntoChunks } from './chunks.mts';
import { isCountedPost } from './countedPosts.mts';
import { lowerCount } from './counts.mts';
import type { FirestoreContext } from './FirestoreContext.mts';
import { deleteDocuments, runSignedInTransaction, updateDocuments } from './onlineWrites.mts';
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

  await deleteDocuments(
    ctx,
    [...comments.docs, ...likes.docs].map(({ ref }) => ref),
  );
};

/** The same for many posts, a few at a time. */
export const deleteCommentsAndLikesOf = async (
  ctx: FirestoreContext,
  posts: ProgressPost[],
): Promise<void> => runFewAtOnce(posts, (post) => deleteCommentsAndLikes(ctx, post.id));

/** Delete the photo files of posts that are already gone. */
export const deletePhotoFiles = async (
  ctx: FirestoreContext,
  posts: ProgressPost[],
): Promise<void> => {
  await deleteStoredPhotos(ctx, posts.flatMap((post) => post.mediaFiles ?? []));
};

/** From then on only their author can read, like or comment on these posts. */
export const hidePosts = async (ctx: FirestoreContext, posts: ProgressPost[]): Promise<void> =>
  updateDocuments(
    ctx,
    posts
      .filter((post) => post.isPrivate === false)
      .map((post) => ({ ref: doc(ctx.db, 'posts', post.id), changes: { isPrivate: true } })),
  );

/**
 * Delete all given posts of one user, with their comments and likes, and lower
 * that user's step count to match. Leaves the journeys and the photo files.
 */
export const deletePostsOfUser = async (
  ctx: FirestoreContext,
  userId: string,
  posts: ProgressPost[],
): Promise<void> => {
  await deleteCommentsAndLikesOf(ctx, posts);

  const userRef = doc(ctx.db, 'users', userId);

  await runInSequence(splitIntoChunks(posts, MAX_BATCH_WRITES), async (postChunk) => {
    const countedPosts = postChunk.filter(isCountedPost);

    await runSignedInTransaction(ctx, async (transaction) => {
      const user = await transaction.get(userRef);

      postChunk.forEach((post) => transaction.delete(doc(ctx.db, 'posts', post.id)));

      // Someone whose account is partly deleted has no profile any more.
      if (user.exists() && countedPosts.length > 0) {
        transaction.update(userRef, {
          stepsCount: lowerCount(user, 'stepsCount', countedPosts.length),
        });
      }
    });
  });
};
