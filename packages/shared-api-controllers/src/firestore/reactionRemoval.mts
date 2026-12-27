import type { DocumentReference } from 'firebase/firestore';
import { lowerCount } from './counts.mts';
import type { FirestoreContext } from './FirestoreContext.mts';
import { runSignedInTransaction } from './onlineWrites.mts';

/** The count in the post that goes down together with one like or comment. */
export type ReactionCountField = 'likesCount' | 'commentsCount';

/** A reaction is stored in posts/{postId}/likes or posts/{postId}/comments. */
export const getPostRefOfReaction = (reactionRef: DocumentReference): DocumentReference => {
  const postRef = reactionRef.parent.parent;

  if (!postRef) {
    throw new Error(`${reactionRef.path} does not belong to a post`);
  }

  return postRef;
};

/**
 * Delete a like or comment and lower the count of its post. Safe to repeat.
 * Fails when the post cannot be read: then its reactions cannot be read either.
 */
export const removeReaction = async (
  ctx: FirestoreContext,
  reactionRef: DocumentReference,
  countField: ReactionCountField,
): Promise<void> => {
  const postRef = getPostRefOfReaction(reactionRef);

  await runSignedInTransaction(ctx, async (transaction) => {
    const [reaction, post] = await Promise.all([
      transaction.get(reactionRef),
      transaction.get(postRef),
    ]);

    if (!reaction.exists()) {
      return;
    }

    transaction.delete(reactionRef);
    transaction.update(postRef, { [countField]: lowerCount(post, countField) });
  });
};
