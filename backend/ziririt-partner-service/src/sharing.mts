import type { PartnerPost } from '@base/shared-types';
import type { DocumentData, Transaction } from 'firebase-admin/firestore';
// By path: the index of that package loads the Firestore SDK for apps.
import { moveCount } from '../../../packages/shared-api-controllers/src/firestore/counts.mts';
import { deletePost } from './deletion.mts';
import { toPostId } from './ids.mts';
import { assertOwnJourney, assertOwnPost } from './ownership.mts';
import { assertNotDeleting, PartnerError, type PartnerContext } from './partnerContext.mts';
import { toPartnerPosts } from './partnerPosts.mts';
import {
  planJourney,
  toLastStepAt,
  toNameChanges,
  toNewJourney,
  toNewPost,
  toNewProfile,
  withCommunity,
} from './sharedDocuments.mts';
import type { ShareRequest } from './shareRequest.mts';
import { reserveNewUsername } from './usernames.mts';

/**
 * Saves the post with everything that counts it, and returns it. When it was saved before, it
 * returns that one and changes nothing. Null when a deletion of it stopped halfway.
 */
const savePost = async (
  ctx: PartnerContext,
  transaction: Transaction,
  request: ShareRequest,
): Promise<DocumentData | null> => {
  const { db, learner } = ctx;
  const { shareId, displayName } = request;
  const journeyPlan = planJourney(learner, request);
  const postRef = db.collection('posts').doc(toPostId(learner, shareId));
  const journeyRef = db.collection('journeys').doc(journeyPlan.id);
  const userRef = db.collection('users').doc(learner.userId);

  await assertNotDeleting(ctx, transaction);
  const [savedPost, savedJourney, savedUser] = await transaction.getAll(
    postRef,
    journeyRef,
    userRef,
  );
  assertOwnPost(savedPost, learner);
  assertOwnJourney(savedJourney, learner);

  if (savedPost.exists) {
    return savedPost.get('isStepPrivate') === true ? null : savedPost.data()!;
  }

  const now = new Date();
  const user: DocumentData =
    savedUser.data() ??
    toNewProfile({
      id: learner.userId,
      username: await reserveNewUsername(ctx, transaction, now),
      displayName,
      now,
    });
  const journey = withCommunity(
    savedJourney.data() ?? toNewJourney({ ...journeyPlan, userId: learner.userId, now }),
    learner,
  );
  const post = toNewPost({ id: postRef.id, learner, journey, request, now });

  transaction.set(userRef, {
    ...user,
    ...toNameChanges(user, displayName, now),
    journeysCount: moveCount(user.journeysCount, savedJourney.exists ? 0 : 1),
    stepsCount: moveCount(user.stepsCount, 1),
  });
  transaction.set(journeyRef, {
    ...journey,
    stepsCount: moveCount(journey.stepsCount, 1),
    lastStepAt: toLastStepAt(journey, now),
    updatedAt: now,
  });
  transaction.create(postRef, post);

  return post;
};

/**
 * Shares a post, once for each share id however often it is asked for. The first one of a
 * learner also makes their profile, and the first one in a journey makes that journey.
 */
export const sharePost = async (
  ctx: PartnerContext,
  request: ShareRequest,
): Promise<PartnerPost> => {
  const save = () => ctx.db.runTransaction((transaction) => savePost(ctx, transaction, request));
  let post = await save();

  // Its comments and likes can still be there, so finish that before it is shared again.
  if (!post) {
    await deletePost(ctx, toPostId(ctx.learner, request.shareId));
    post = await save();
  }

  if (!post) {
    throw new PartnerError('deletion-in-progress', 'This post is being deleted right now');
  }

  const [partnerPost] = await toPartnerPosts(ctx, [post]);
  return partnerPost;
};
