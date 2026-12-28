import { deleteField, doc, runTransaction, type Transaction } from 'firebase/firestore';
import { loadOtherCountedPosts, type OtherCountedPosts } from './countedPosts.mts';
import { requireUid, type FirestoreContext } from './FirestoreContext.mts';
import { isJourneyPrivate } from './journeyMappers.mts';
import { getPostFromServer } from './postLookups.mts';
import { findPostsWithPrivateQuote } from './quotedPosts.mts';
import { removeQuotesOf } from './quoteRemoval.mts';
import { QuotesNotRemovedError } from './quotesNotRemovedError.mts';
import { isSameVersion, startOverWhenStepChanged, StepChangedError } from './stepChangedError.mts';
import { readPostWithTotals, saveAuthorTotals, saveJourneyTotals } from './stepTotals.mts';
import type { Journey, ProgressPost } from './types.mts';

/** Whether nobody but its author can read a post. The rules check the same. */
export const isPostPrivate = (
  journey: Pick<Journey, 'isPrivate'>,
  post: Pick<ProgressPost, 'isStepPrivate'>,
): boolean => isJourneyPrivate(journey) || post.isStepPrivate === true;

interface PostPrivacy {
  isStepPrivate: boolean;
  isPrivate: boolean;
  /** The try that opens the post. A private post has none. */
  sharingId?: string;
  isQuoteRemoved?: boolean;
}

interface LookedUpPost {
  post: ProgressPost;
  otherPosts: OtherCountedPosts;
  /** The post changed while this was saving it, so it had to look again. */
  isStartedOver: boolean;
}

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
 * An earlier try to open the post may still be on its way to the server, where it would open a
 * post that its author now wants private. The server refuses it once the post has changed.
 */
const refuseLateSharing = (
  ctx: FirestoreContext,
  transaction: Transaction,
  post: ProgressPost,
): void => {
  transaction.update(doc(ctx.db, 'posts', post.id), { updatedAt: new Date() });
};

/**
 * The author shares a step that is open already, which another phone may not show yet. The
 * last try owns the step from then on, so that undoing the one before leaves it open.
 *
 * When another try opened it only while this one was on its way, nobody can tell which is the
 * last. Then this one fails, rather than be saved as part of a try that may be undone.
 */
const takeOverSharing = (
  ctx: FirestoreContext,
  transaction: Transaction,
  post: ProgressPost,
  { sharingId, lookedUp }: { sharingId: string | undefined; lookedUp: LookedUpPost },
): void => {
  // Also when this transaction runs again because its own answer got lost.
  if (post.sharingId === sharingId) {
    return;
  }

  const wasOpenBefore = !lookedUp.isStartedOver && lookedUp.post.isStepPrivate !== true;

  if (!wasOpenBefore || lookedUp.post.sharingId !== post.sharingId) {
    throw new Error('The step was shared in another way meanwhile');
  }

  transaction.update(doc(ctx.db, 'posts', post.id), {
    sharingId: sharingId ?? deleteField(),
    updatedAt: new Date(),
  });
};

/**
 * Leave a post open that another try opened. It changes all the same, because the try that is
 * undone may still be on its way, and would take the post over.
 */
const keepPostOpen = async (ctx: FirestoreContext, lookedUpPost: ProgressPost): Promise<void> =>
  runTransaction(ctx.db, async (transaction) => {
    const { post } = await readPostWithTotals(ctx, transaction, lookedUpPost);

    if (!post || !isSameVersion(post, lookedUpPost)) {
      throw new StepChangedError();
    }

    refuseLateSharing(ctx, transaction, post);
  });

/** Save who can read a post, together with the totals that count it from then on, or no longer. */
const savePostPrivacy = async (
  ctx: FirestoreContext,
  lookedUp: LookedUpPost,
  toPrivacy: (journey: Journey | null) => PostPrivacy,
): Promise<void> => {
  const { post: lookedUpPost, otherPosts } = lookedUp;

  return runTransaction(ctx.db, async (transaction) => {
    const { post, journey, author } = await readPostWithTotals(ctx, transaction, lookedUpPost);
    const { isQuoteRemoved, sharingId, ...privacy } = toPrivacy(journey);
    const { isPrivate, isStepPrivate } = privacy;

    // Also when this transaction runs again because its own answer got lost.
    if (post?.isPrivate === isPrivate && (post.isStepPrivate ?? false) === isStepPrivate) {
      if (isStepPrivate) {
        refuseLateSharing(ctx, transaction, post);
        return;
      }

      takeOverSharing(ctx, transaction, post, { sharingId, lookedUp });
      return;
    }

    if (!post || !isSameVersion(post, lookedUpPost)) {
      throw new StepChangedError();
    }

    const change = { before: post, after: { ...post, ...privacy } };
    transaction.update(doc(ctx.db, 'posts', post.id), {
      ...privacy,
      sharingId: sharingId ?? deleteField(),
      ...(isQuoteRemoved && { inspiredBy: deleteField() }),
      updatedAt: new Date(),
    });

    if (journey) {
      saveJourneyTotals(ctx, transaction, journey, change, otherPosts);
    }

    if (author) {
      saveAuthorTotals(ctx, transaction, author, change);
    }
  });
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
