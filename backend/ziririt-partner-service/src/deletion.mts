import type { DocumentReference, DocumentSnapshot } from 'firebase-admin/firestore';
import { guardTransactions, runUntilEnded } from './deletionGuard.mts';
import { startDeletion } from './deletionMark.mts';
import { assertFromPartnerApp, finishDeletion } from './deletionOfLearner.mts';
import { deleteHiddenPost, removeQuotes } from './deletionOfPosts.mts';
import { takeOutOfTotals } from './deletionTotals.mts';
import { PATIENTLY } from './firestoreAccess.mts';
import {
  isPossibleDocumentId,
  isVisiblePost,
  PartnerError,
  type Learner,
  type PartnerContext,
} from './partnerContext.mts';

/** Only a deletion hides a post of a learner like this. No total counts such a post. */
const isHidden = (post: DocumentSnapshot): boolean => post.get('isStepPrivate') === true;

const isOwnPost = ({ userId, source }: Learner, post: DocumentSnapshot): boolean =>
  post.get('userId') === userId && post.get('source') === source;

/**
 * From then on the post is gone for everyone: nobody can see, quote or react to it. Null when
 * the learner has none to delete. What is left to do after that can take many transactions.
 */
const hideOwnPost = async (
  { db, learner }: PartnerContext,
  postId: string,
): Promise<DocumentReference | null> => {
  if (!isPossibleDocumentId(postId)) {
    return null;
  }

  const postRef = db.collection('posts').doc(postId);

  return db.runTransaction(async (transaction) => {
    const post = await transaction.get(postRef);

    if (!post.exists) {
      return null;
    }

    if (!isOwnPost(learner, post)) {
      // Any other answer than for a post that is gone would tell them that there is one.
      if (!isVisiblePost(learner, post)) {
        return null;
      }

      throw new PartnerError('not-found', 'This is not a post of yours');
    }

    if (!isHidden(post)) {
      await takeOutOfTotals(db, transaction, post);
      transaction.update(postRef, {
        isPrivate: true,
        isStepPrivate: true,
        updatedAt: new Date(),
      });
    }

    return postRef;
  }, PATIENTLY);
};

/**
 * Deletes a post of the learner and everything on it. Succeeds when it is gone already, and
 * finishes a deletion that broke off. Throws 'not-found' for a post that the learner can see
 * and that somebody else shared.
 */
export const deletePost = async (ctx: PartnerContext, postId: string): Promise<void> => {
  const { db } = ctx;
  const postRef = await hideOwnPost(ctx, postId);

  if (!postRef) {
    return;
  }

  // Once it is gone, sharing it again stores a new post under the same id.
  const run = guardTransactions(db, async (transaction) =>
    isHidden(await transaction.get(postRef)),
  );

  await runUntilEnded(async () => {
    await removeQuotes(run, db.collection('posts'), { 'inspiredBy.stepId': postId });
    await deleteHiddenPost(run, postRef);
  });
};

/**
 * Deletes everything that is stored for the learner. Succeeds when there is nothing. When it
 * breaks off, the learner can store nothing until another call has finished it, or the command
 * in finishDeletions.mts.
 */
export const deleteLearner = async ({ db, learner }: PartnerContext): Promise<void> => {
  const { userId } = learner;
  assertFromPartnerApp(userId);

  const run = await startDeletion(db, userId);
  await finishDeletion(run, db, userId);
};
