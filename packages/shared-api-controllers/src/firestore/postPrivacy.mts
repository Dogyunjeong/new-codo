import { deleteField, doc, runTransaction, type Transaction } from 'firebase/firestore';
import { loadOtherCountedPosts, type OtherCountedPosts } from './countedPosts.mts';
import { requireUid, type FirestoreContext } from './FirestoreContext.mts';
import { isJourneyPrivate } from './journeyMappers.mts';
import { getPostFromServer } from './postLookups.mts';
import { findPostsWithPrivateQuote } from './quotedPosts.mts';
import { removeQuotesOf } from './quoteRemoval.mts';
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
  isQuoteRemoved?: boolean;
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

/** Save who can read a post, together with the totals that count it from then on, or no longer. */
const savePostPrivacy = async (
  ctx: FirestoreContext,
  lookedUpPost: ProgressPost,
  otherPosts: OtherCountedPosts,
  toPrivacy: (journey: Journey | null) => PostPrivacy,
): Promise<void> =>
  runTransaction(ctx.db, async (transaction) => {
    const { post, journey, author } = await readPostWithTotals(ctx, transaction, lookedUpPost);
    const { isQuoteRemoved, ...privacy } = toPrivacy(journey);
    const { isPrivate, isStepPrivate } = privacy;

    // Also when this transaction runs again because its own answer got lost.
    if (post?.isPrivate === isPrivate && (post.isStepPrivate ?? false) === isStepPrivate) {
      if (isStepPrivate) {
        refuseLateSharing(ctx, transaction, post);
      }

      return;
    }

    if (!post || !isSameVersion(post, lookedUpPost)) {
      throw new StepChangedError();
    }

    const change = { before: post, after: { ...post, ...privacy } };
    transaction.update(doc(ctx.db, 'posts', post.id), {
      ...privacy,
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

const makePostPrivate = async (ctx: FirestoreContext, postId: string): Promise<void> => {
  await startOverWhenStepChanged(async () => {
    const post = await getOwnPost(ctx, postId);
    const otherPosts = await loadOtherCountedPosts(ctx, post);

    await savePostPrivacy(ctx, post, otherPosts, () => ({ isStepPrivate: true, isPrivate: true }));
  });

  // Also when it was private before, because an earlier try can have stopped right here.
  await removeQuotesOf(ctx, [postId]);
};

const openPost = async (ctx: FirestoreContext, postId: string): Promise<void> =>
  startOverWhenStepChanged(async () => {
    const post = await getOwnPost(ctx, postId);
    const [otherPosts, postsWithPrivateQuote] = await Promise.all([
      loadOtherCountedPosts(ctx, post),
      findPostsWithPrivateQuote(ctx, [post]),
    ]);

    await savePostPrivacy(ctx, post, otherPosts, (journey) => {
      if (!journey) {
        throw new Error('Journey not found');
      }

      const isPrivate = isPostPrivate(journey, { isStepPrivate: false });

      return {
        isStepPrivate: false,
        isPrivate,
        isQuoteRemoved: !isPrivate && postsWithPrivateQuote.has(postId),
      };
    });
  });

/**
 * Keep one step of the signed-in user to themselves, or open it again to everyone who can
 * see its journey. Safe to repeat.
 */
export const setPostPrivate = async (
  ctx: FirestoreContext,
  postId: string,
  isStepPrivate: boolean,
): Promise<void> => {
  if (isStepPrivate) {
    return makePostPrivate(ctx, postId);
  }

  return openPost(ctx, postId);
};
