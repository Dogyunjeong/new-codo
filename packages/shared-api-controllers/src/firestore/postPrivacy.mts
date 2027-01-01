import { loadOtherCountedPosts } from './countedPosts.mts';
import { requireUid, type FirestoreContext } from './FirestoreContext.mts';
import { getPostFromServer } from './postLookups.mts';
import { keepPostOpen, savePostPrivacy } from './postPrivacySaving.mts';
import { isPostPrivate } from './privacyChecks.mts';
import { findPostsWithPrivateQuote } from './quotedPosts.mts';
import { removeQuotesOf } from './quoteRemoval.mts';
import { QuotesNotRemovedError } from './quotesNotRemovedError.mts';
import { startOverWhenStepChanged } from './stepChangedError.mts';
import type { ProgressPost } from './types.mts';

const getOwnPost = async (ctx: FirestoreContext, postId: string): Promise<ProgressPost> => {
  const post = await getPostFromServer(ctx, postId);

  if (!post) {
    throw new Error('Step not found');
  }

  if (post.userId !== requireUid(ctx)) {
    throw new Error('Only own steps can be made private or opened');
  }

  return post;
};

/**
 * Throws a QuotesNotRemovedError when the post is private, but its words are still quoted.
 * Leaves the post open when `isKeptOpen` says so about the post as it is stored now.
 */
const makePostPrivate = async (
  ctx: FirestoreContext,
  postId: string,
  isKeptOpen: (post: ProgressPost) => boolean = () => false,
): Promise<void> => {
  const isPostPrivateNow = await startOverWhenStepChanged(async (isStartedOver) => {
    const post = await getOwnPost(ctx, postId);

    if (isKeptOpen(post)) {
      await keepPostOpen(ctx, post);
      return false;
    }

    const otherPosts = await loadOtherCountedPosts(ctx, post);
    await savePostPrivacy(ctx, { post, otherPosts, isStartedOver }, () => ({
      isStepPrivate: true,
      isPrivate: true,
    }));
    return true;
  });

  // Also when it was private before, because an earlier try can have stopped right here.
  if (isPostPrivateNow) {
    await removeQuotesOf(ctx, [postId]).catch((error: unknown) => {
      throw new QuotesNotRemovedError(error);
    });
  }
};

const openPost = async (
  ctx: FirestoreContext,
  postId: string,
  sharingId: string | undefined,
): Promise<void> =>
  startOverWhenStepChanged(async (isStartedOver) => {
    const post = await getOwnPost(ctx, postId);
    const [otherPosts, postsWithPrivateQuote] = await Promise.all([
      loadOtherCountedPosts(ctx, post),
      findPostsWithPrivateQuote(ctx, [post]),
    ]);

    await savePostPrivacy(ctx, { post, otherPosts, isStartedOver }, (journey) => {
      if (!journey) {
        throw new Error('Journey not found');
      }

      const isPrivate = isPostPrivate(journey, { isStepPrivate: false });

      return {
        isStepPrivate: false,
        isPrivate,
        sharingId,
        isQuoteRemoved: !isPrivate && postsWithPrivateQuote.has(postId),
      };
    });
  });

/**
 * Keep one step of the signed-in user to themselves, or open it again to everyone who can
 * see its journey. Safe to repeat. Opening it stores `sharingId`, so that `undoPostSharing`
 * can take back this one try.
 */
export const setPostPrivate = async (
  ctx: FirestoreContext,
  postId: string,
  isStepPrivate: boolean,
  sharingId?: string,
): Promise<void> => {
  if (isStepPrivate) {
    return makePostPrivate(ctx, postId);
  }

  return openPost(ctx, postId, sharingId);
};

/**
 * Make a post private again because the try to open it with this id failed, as far as the app
 * knows. A post that is open for another reason stays open: its author decided that later,
 * such as on another phone. Safe to repeat.
 */
export const undoPostSharing = async (
  ctx: FirestoreContext,
  postId: string,
  sharingId: string,
): Promise<void> =>
  makePostPrivate(
    ctx,
    postId,
    (post) => post.isStepPrivate !== true && post.sharingId !== sharingId,
  );
