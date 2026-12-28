import { doc, getDocFromServer, runTransaction, where } from 'firebase/firestore';
import { MAX_BATCH_WRITES } from './chunks.mts';
import { isCountedPost } from './countedPosts.mts';
import { lowerCount } from './counts.mts';
import type { FirestoreContext } from './FirestoreContext.mts';
import { snapshotToEntity } from './mappers.mts';
import { deleteCommentsAndLikesOf, deletePhotoFiles, deletePostsOfUser } from './postDeletion.mts';
import { fetchPosts } from './postQueries.mts';
import { removeQuotesOfPrivatePosts } from './quoteRemoval.mts';
import { isSameVersion, startOverWhenStepChanged, StepChangedError } from './stepChangedError.mts';
import { readJourney } from './stepTotals.mts';
import type { Journey, ProgressPost } from './types.mts';

/** Deletes the last posts together with their journey, and lowers the counts of its owner. */
const deleteJourneyWithLastPosts = async (
  ctx: FirestoreContext,
  lookedUpJourney: Journey,
  lastPosts: ProgressPost[],
): Promise<void> =>
  runTransaction(ctx.db, async (transaction) => {
    const ownerRef = doc(ctx.db, 'users', lookedUpJourney.userId);
    const [journey, owner] = await Promise.all([
      readJourney(ctx, transaction, lookedUpJourney.id),
      transaction.get(ownerRef),
    ]);

    // Also when this transaction runs again because its own answer got lost.
    if (!journey) {
      return;
    }

    // Such as a step that was just added from another device, and would be left behind. Only a
    // private one is not noticed, because it changes nothing in the journey.
    if (!isSameVersion(journey, lookedUpJourney)) {
      throw new StepChangedError();
    }

    lastPosts.forEach(({ id }) => transaction.delete(doc(ctx.db, 'posts', id)));
    transaction.delete(doc(ctx.db, 'journeys', journey.id));
    transaction.update(ownerRef, {
      journeysCount: lowerCount(owner, 'journeysCount'),
      // Not by the count of the journey, which can be too low in an old one.
      stepsCount: lowerCount(owner, 'stepsCount', lastPosts.filter(isCountedPost).length),
    });
  });

const deleteJourney = async (ctx: FirestoreContext, journeyId: string): Promise<void> => {
  const journey = snapshotToEntity<Journey>(
    await getDocFromServer(doc(ctx.db, 'journeys', journeyId)),
  );

  if (!journey) {
    return;
  }

  const posts = await fetchPosts(
    ctx,
    where('userId', '==', journey.userId),
    where('journeyId', '==', journeyId),
  );
  await removeQuotesOfPrivatePosts(ctx, posts);

  // One transaction cannot hold all the posts of a very long journey, so most of them go first.
  const lastPosts = posts.slice(0, MAX_BATCH_WRITES);
  const otherPosts = posts.slice(MAX_BATCH_WRITES);
  await deletePostsOfUser(ctx, journey.userId, otherPosts);
  await deletePhotoFiles(ctx, otherPosts);

  await deleteCommentsAndLikesOf(ctx, lastPosts);
  await deleteJourneyWithLastPosts(ctx, journey, lastPosts);
  await deletePhotoFiles(ctx, lastPosts);
};

/**
 * Delete a journey with all its posts. Safe to repeat if it stops halfway: the counts of
 * the owner change together with the posts and the journey that they count.
 */
export const deleteJourneyAndItsPosts = async (
  ctx: FirestoreContext,
  journeyId: string,
): Promise<void> => startOverWhenStepChanged(() => deleteJourney(ctx, journeyId));
