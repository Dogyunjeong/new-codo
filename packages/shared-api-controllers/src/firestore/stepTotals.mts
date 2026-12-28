import { deleteField, doc, type DocumentReference, type Transaction } from 'firebase/firestore';
import { isCountedPost, requireCurrentPosts, type OtherCountedPosts } from './countedPosts.mts';
import { moveCount } from './counts.mts';
import type { FirestoreContext } from './FirestoreContext.mts';
import { toJourneyWithoutPost } from './journeyWithoutPost.mts';
import { toJourneyWithChangedPost, toJourneyWithNewPost } from './journeyWithPost.mts';
import { snapshotToEntity } from './mappers.mts';
import { getHappenedAt } from './stepTime.mts';
import type { Journey, ProgressPost, StoredUser } from './types.mts';

// Everyone can read how many steps a journey and a user have, and from the journey also when
// the last one happened and its cover. Whatever changes a post keeps these totals right here,
// in the same transaction.

/** A post before and after a change. Null before it is saved, and once it is deleted. */
interface PostChange {
  before: ProgressPost | null;
  after: ProgressPost | null;
}

const readEntity = async <T,>(
  transaction: Transaction,
  ref: DocumentReference,
): Promise<T | null> => snapshotToEntity<T>(await transaction.get(ref));

/** Null for a journey that does not exist. */
export const readJourney = async (
  ctx: FirestoreContext,
  transaction: Transaction,
  journeyId: string,
): Promise<Journey | null> =>
  // Old posts may have no journey. Firestore refuses an empty id, a missing one is fine.
  readEntity<Journey>(transaction, doc(ctx.db, 'journeys', journeyId || 'none'));

/** A post with its journey and its author. Null for each that does not exist. */
export const readPostWithTotals = async (
  ctx: FirestoreContext,
  transaction: Transaction,
  { id, journeyId, userId }: Pick<ProgressPost, 'id' | 'journeyId' | 'userId'>,
) => {
  const [post, journey, author] = await Promise.all([
    readEntity<ProgressPost>(transaction, doc(ctx.db, 'posts', id)),
    readJourney(ctx, transaction, journeyId),
    readEntity<StoredUser>(transaction, doc(ctx.db, 'users', userId)),
  ]);

  return { post, journey, author };
};

const toPostCountedIn = (journey: Journey, post: ProgressPost | null): ProgressPost | null => {
  if (post?.journeyId !== journey.id || !isCountedPost(post)) {
    return null;
  }

  return post;
};

/** The others do not matter for a new post that is later than all of them. */
const getPostsBesidesNewPost = (
  journey: Journey,
  newPost: ProgressPost,
  otherPosts: OtherCountedPosts | null,
): ProgressPost[] => {
  const isLatest = getHappenedAt(newPost) >= (journey.lastStepAt ?? new Date(0));

  if (!otherPosts && isLatest) {
    return [];
  }

  return requireCurrentPosts(journey, otherPosts);
};

/** Null when the journey counts the post neither before nor after the change. */
const toChangedJourney = (
  journey: Journey,
  { before, after }: PostChange,
  otherPosts: OtherCountedPosts | null,
): Journey | null => {
  const countedBefore = toPostCountedIn(journey, before);
  const countedAfter = toPostCountedIn(journey, after);

  if (countedBefore && countedAfter) {
    return toJourneyWithChangedPost(
      journey,
      { before: countedBefore, after: countedAfter },
      requireCurrentPosts(journey, otherPosts),
    );
  }

  if (countedBefore) {
    return toJourneyWithoutPost(journey, countedBefore, requireCurrentPosts(journey, otherPosts));
  }

  if (countedAfter) {
    return toJourneyWithNewPost(
      journey,
      countedAfter,
      getPostsBesidesNewPost(journey, countedAfter, otherPosts),
    );
  }

  return null;
};

/**
 * Save the totals of a journey that a changed post is or was in, and return the journey with
 * them. Writes nothing for a private post, so that nobody can tell that it exists. Throws a
 * StepChangedError when the totals depend on other posts, but those are null or out of date.
 */
export const saveJourneyTotals = (
  ctx: FirestoreContext,
  transaction: Transaction,
  journey: Journey,
  change: PostChange,
  otherPosts: OtherCountedPosts | null,
): Journey => {
  const changedJourney = toChangedJourney(journey, change, otherPosts);

  if (!changedJourney) {
    return journey;
  }

  const { stepsCount, lastStepAt, coverImageUrl } = changedJourney;
  transaction.update(doc(ctx.db, 'journeys', journey.id), {
    stepsCount,
    lastStepAt,
    coverImageUrl: coverImageUrl ?? deleteField(),
    updatedAt: new Date(),
  });

  return changedJourney;
};

const toCount = (post: ProgressPost | null): number => Number(post !== null && isCountedPost(post));

/** Save how many steps the author of a changed post has. Writes nothing for a private post. */
export const saveAuthorTotals = (
  ctx: FirestoreContext,
  transaction: Transaction,
  author: StoredUser,
  { before, after }: PostChange,
): void => {
  const change = toCount(after) - toCount(before);

  if (change === 0) {
    return;
  }

  transaction.update(doc(ctx.db, 'users', author.id), {
    stepsCount: moveCount(author.stepsCount, change),
  });
};
