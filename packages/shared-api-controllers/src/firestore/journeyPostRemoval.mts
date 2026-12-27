import { doc, runTransaction } from 'firebase/firestore';
import { lowerCount } from './counts.mts';
import type { FirestoreContext } from './FirestoreContext.mts';
import { getRemainingJourneyPosts, toJourneyWithoutPost } from './journeyWithoutPost.mts';
import { deleteCommentsAndLikes, deletePhotoFiles } from './postDeletion.mts';
import { getStoredPost } from './postLookups.mts';

/** Delete one post and everything on it, and take it out of its journey and the user's count. */
export const removePostFromJourney = async (
  ctx: FirestoreContext,
  postId: string,
): Promise<void> => {
  const post = await getStoredPost(ctx, postId);

  if (!post) {
    return;
  }

  const remainingPosts = await getRemainingJourneyPosts(ctx, post);
  await deleteCommentsAndLikes(ctx, postId);

  const postRef = doc(ctx.db, 'posts', postId);
  const userRef = doc(ctx.db, 'users', post.userId);
  // Old posts may have no journey; Firestore refuses an empty id, a missing one is fine.
  const journeyRef = doc(ctx.db, 'journeys', post.journeyId || 'none');

  await runTransaction(ctx.db, async (transaction) => {
    const [currentPost, user, journeySnapshot] = await Promise.all([
      transaction.get(postRef),
      transaction.get(userRef),
      transaction.get(journeyRef),
    ]);

    if (!currentPost.exists()) {
      return;
    }

    transaction.delete(postRef);
    transaction.update(userRef, { stepsCount: lowerCount(user, 'stepsCount') });

    if (!journeySnapshot.exists()) {
      return;
    }

    transaction.update(journeyRef, toJourneyWithoutPost(journeySnapshot, post, remainingPosts));
  });

  await deletePhotoFiles(ctx, [post]);
};
