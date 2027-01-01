import { PostType, type PartnerReactionState } from '@base/shared-types';
import type { DocumentReference, DocumentSnapshot } from 'firebase-admin/firestore';
// By path: the index of that package loads the Firestore SDK for apps.
import { moveCount } from '../../../packages/shared-api-controllers/src/firestore/counts.mts';
import { getBlockRefs } from './blocks.mts';
import { PATIENTLY } from './firestoreAccess.mts';
import {
  assertNotDeleting,
  assertVisiblePost,
  getPostRef,
  PartnerError,
  type PartnerContext,
} from './partnerContext.mts';

// A reaction is the like of Ziririt, so that both apps count the same.

const getLikeRef = (postRef: DocumentReference, { learner }: PartnerContext): DocumentReference =>
  postRef.collection('likes').doc(learner.userId);

const countReactions = (post: DocumentSnapshot, change = 0): number =>
  moveCount(post.get('likesCount'), change);

/** Safe to repeat: the count moves only when the reaction is new. */
export const addReaction = async (
  ctx: PartnerContext,
  postId: string,
): Promise<PartnerReactionState> => {
  const { db, learner } = ctx;
  const postRef = getPostRef(ctx, postId);
  // Tells who the author is, which never changes. The transaction can then read the rest at once
  // and holds the post only for a moment, so that many people can react to it together.
  const foundPost = await postRef.get();
  assertVisiblePost(learner, foundPost);
  const blockRefs = getBlockRefs(ctx, foundPost.get('userId'));

  return db.runTransaction(async (transaction) => {
    await assertNotDeleting(ctx, transaction);

    const [post, like, ...blocks] = await transaction.getAll(
      postRef,
      getLikeRef(postRef, ctx),
      ...blockRefs,
    );
    assertVisiblePost(learner, post);

    if (blocks.some((block) => block.exists)) {
      throw new PartnerError('blocked', 'A block stands between you and this person');
    }

    if (like.exists) {
      return { reactionsCount: countReactions(post), isReactedByMe: true };
    }

    const likesCount = countReactions(post, 1);
    transaction.create(like.ref, {
      userId: learner.userId,
      postId,
      postType: PostType.PROGRESS_POST,
      createdAt: new Date(),
    });
    transaction.update(postRef, { likesCount });

    return { reactionsCount: likesCount, isReactedByMe: true };
  }, PATIENTLY);
};

/**
 * Takes the learner's own reaction back, also from a post that became private since, and
 * across a block. Safe to repeat while they can see the post.
 */
export const removeReaction = async (
  ctx: PartnerContext,
  postId: string,
): Promise<PartnerReactionState> => {
  const postRef = getPostRef(ctx, postId);

  return ctx.db.runTransaction(async (transaction) => {
    const [post, like] = await transaction.getAll(postRef, getLikeRef(postRef, ctx));

    // With nothing to take back, only those who can see the post are told its count.
    if (!post.exists || !like.exists) {
      assertVisiblePost(ctx.learner, post);
      return { reactionsCount: countReactions(post), isReactedByMe: false };
    }

    const likesCount = countReactions(post, -1);
    transaction.delete(like.ref);
    transaction.update(postRef, { likesCount });

    return { reactionsCount: likesCount, isReactedByMe: false };
  }, PATIENTLY);
};
