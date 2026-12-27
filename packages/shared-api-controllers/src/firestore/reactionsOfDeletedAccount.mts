import {
  collectionGroup,
  getDocFromServer,
  getDocsFromServer,
  increment,
  query,
  where,
  type DocumentReference,
  type FieldValue,
  type Transaction,
} from 'firebase/firestore';
import { getAccountRef } from './accountDeletionMark.mts';
import { runFewAtOnce, runInSequence } from './chunks.mts';
import { isPermissionDenied } from './documentLookups.mts';
import type { FirestoreContext } from './FirestoreContext.mts';
import { commitWrites, deleteDocuments } from './onlineWrites.mts';
import {
  getPostRefOfReaction,
  removeReaction,
  type ReactionCountField,
} from './reactionRemoval.mts';
import type { StoredAccount } from './types.mts';

type ReactionCollection = 'likes' | 'comments';

const COUNT_FIELDS: Record<ReactionCollection, ReactionCountField> = {
  likes: 'likesCount',
  comments: 'commentsCount',
};

/** What became of a post after the user liked it or commented on it. */
type PostState = 'readable' | 'private' | 'deleted';

const getPostState = async (postRef: DocumentReference): Promise<PostState> => {
  try {
    const post = await getDocFromServer(postRef);
    return post.exists() ? 'readable' : 'deleted';
  } catch (error) {
    if (isPermissionDenied(error)) {
      return 'private';
    }

    throw error;
  }
};

/**
 * firestore.rules let someone lower the comment count of a post they cannot read
 * only together with a comment of their own. The write of a count cannot say which
 * comment that is, so the private account does. A like is found by the user's id.
 */
const nameDeletedComment = (
  ctx: FirestoreContext,
  uid: string,
  transaction: Transaction,
  commentRef: DocumentReference,
): void => {
  const deletedComment: StoredAccount = { deletedCommentId: commentRef.id };
  transaction.set(getAccountRef(ctx, uid), deletedComment, { merge: true });
};

/**
 * The count of a private post cannot be read, so first try one less. The rules
 * refuse that when it is 0 already, as old counts can be too low. Then it stays 0.
 */
const removeReactionFromPrivatePost = async (
  ctx: FirestoreContext,
  uid: string,
  reactionRef: DocumentReference,
  countField: ReactionCountField,
): Promise<void> => {
  const removeWithCount = (newCount: FieldValue | number): Promise<void> =>
    commitWrites(ctx, (transaction) => {
      if (countField === 'commentsCount') {
        nameDeletedComment(ctx, uid, transaction, reactionRef);
      }

      transaction.delete(reactionRef);
      transaction.update(getPostRefOfReaction(reactionRef), { [countField]: newCount });
    });

  try {
    await removeWithCount(increment(-1));
  } catch (error) {
    if (!isPermissionDenied(error)) {
      throw error;
    }

    await removeWithCount(0);
  }
};

/** One at a time, because each of them lowers the same count. */
const removeReactionsFromPost = async (
  ctx: FirestoreContext,
  uid: string,
  reactionRefs: DocumentReference[],
  countField: ReactionCountField,
): Promise<void> => {
  const postState = await getPostState(getPostRefOfReaction(reactionRefs[0]));

  if (postState === 'deleted') {
    return deleteDocuments(ctx, reactionRefs);
  }

  if (postState === 'private') {
    return runInSequence(reactionRefs, (reactionRef) =>
      removeReactionFromPrivatePost(ctx, uid, reactionRef, countField),
    );
  }

  return runInSequence(reactionRefs, (reactionRef) => removeReaction(ctx, reactionRef, countField));
};

const groupByPost = (reactionRefs: DocumentReference[]): DocumentReference[][] => {
  const refsByPostPath = new Map<string, DocumentReference[]>();

  reactionRefs.forEach((reactionRef) => {
    const postPath = getPostRefOfReaction(reactionRef).path;
    refsByPostPath.set(postPath, [...(refsByPostPath.get(postPath) ?? []), reactionRef]);
  });

  return [...refsByPostPath.values()];
};

/**
 * Take back every like or comment a user left on posts, also when the post was made
 * private or deleted since. Returns whether there was any.
 */
export const removeReactionsOfUser = async (
  ctx: FirestoreContext,
  uid: string,
  reactionCollection: ReactionCollection,
): Promise<boolean> => {
  const reactions = await getDocsFromServer(
    query(collectionGroup(ctx.db, reactionCollection), where('userId', '==', uid)),
  );
  const reactionRefs = reactions.docs.map(({ ref }) => ref);

  await runFewAtOnce(groupByPost(reactionRefs), (reactionRefsOfPost) =>
    removeReactionsFromPost(ctx, uid, reactionRefsOfPost, COUNT_FIELDS[reactionCollection]),
  );

  return reactionRefs.length > 0;
};
