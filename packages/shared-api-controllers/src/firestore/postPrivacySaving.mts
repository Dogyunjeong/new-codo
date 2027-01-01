import { deleteField, doc, runTransaction, type Transaction } from 'firebase/firestore';
import type { OtherCountedPosts } from './countedPosts.mts';
import type { FirestoreContext } from './FirestoreContext.mts';
import { isSameVersion, StepChangedError } from './stepChangedError.mts';
import { readPostWithTotals, saveAuthorTotals, saveJourneyTotals } from './stepTotals.mts';
import type { Journey, ProgressPost } from './types.mts';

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
export const keepPostOpen = async (
  ctx: FirestoreContext,
  lookedUpPost: ProgressPost,
): Promise<void> =>
  runTransaction(ctx.db, async (transaction) => {
    const { post } = await readPostWithTotals(ctx, transaction, lookedUpPost);

    if (!post || !isSameVersion(post, lookedUpPost)) {
      throw new StepChangedError();
    }

    refuseLateSharing(ctx, transaction, post);
  });

/** Save who can read a post, together with the totals that count it from then on, or no longer. */
export const savePostPrivacy = async (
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
