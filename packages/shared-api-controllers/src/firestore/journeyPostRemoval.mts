import { doc, runTransaction } from 'firebase/firestore';
import { isCountedPost, loadOtherCountedPosts } from './countedPosts.mts';
import type { FirestoreContext } from './FirestoreContext.mts';
import { deleteCommentsAndLikes, deletePhotoFiles } from './postDeletion.mts';
import { getPostFromServer } from './postLookups.mts';
import { removeQuotesOfPrivatePosts } from './quoteRemoval.mts';
import { isSameVersion, startOverWhenStepChanged, StepChangedError } from './stepChangedError.mts';
import { readPostWithTotals, saveAuthorTotals, saveJourneyTotals } from './stepTotals.mts';

const removePost = async (ctx: FirestoreContext, postId: string): Promise<void> => {
  const lookedUpPost = await getPostFromServer(ctx, postId);

  if (!lookedUpPost) {
    return;
  }

  const otherPosts = isCountedPost(lookedUpPost)
    ? await loadOtherCountedPosts(ctx, lookedUpPost)
    : null;
  await removeQuotesOfPrivatePosts(ctx, [lookedUpPost]);
  await deleteCommentsAndLikes(ctx, postId);

  await runTransaction(ctx.db, async (transaction) => {
    const { post, journey, author } = await readPostWithTotals(ctx, transaction, lookedUpPost);

    // Also when this transaction runs again because its own answer got lost.
    if (!post) {
      return;
    }

    if (!isSameVersion(post, lookedUpPost)) {
      throw new StepChangedError();
    }

    const change = { before: post, after: null };
    transaction.delete(doc(ctx.db, 'posts', postId));

    if (journey) {
      saveJourneyTotals(ctx, transaction, journey, change, otherPosts);
    }

    if (author) {
      saveAuthorTotals(ctx, transaction, author, change);
    }
  });

  await deletePhotoFiles(ctx, [lookedUpPost]);
};

/** Delete one post and everything on it, and take it out of its journey and the user's count. */
export const removePostFromJourney = async (ctx: FirestoreContext, postId: string): Promise<void> =>
  startOverWhenStepChanged(() => removePost(ctx, postId));
