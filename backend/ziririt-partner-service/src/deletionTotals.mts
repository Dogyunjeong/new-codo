import type { Journey, ProgressPost } from '@base/shared-types';
import {
  FieldValue,
  Timestamp,
  type DocumentSnapshot,
  type Firestore,
  type Transaction,
} from 'firebase-admin/firestore';
// By path: the index of that package loads the Firestore SDK for apps.
import { moveCount } from '../../../packages/shared-api-controllers/src/firestore/counts.mts';
import { toJourneyWithoutPost } from '../../../packages/shared-api-controllers/src/firestore/journeyWithoutPost.mts';

/** The app's own code, which works out the totals, wants dates instead of timestamps. */
const toEntity = <T,>(document: DocumentSnapshot): T =>
  Object.fromEntries(
    Object.entries(document.data() ?? {}).map(([field, value]) => [
      field,
      value instanceof Timestamp ? value.toDate() : value,
    ]),
  ) as T;

/**
 * Call it once the transaction has read the journey. Whatever changes which posts count also
 * writes their journey, so what this finds stays right until the transaction is saved. As a
 * part of the transaction, it would keep others from reacting to all of these posts meanwhile.
 */
const findOtherCountedPosts = async (
  db: Firestore,
  post: DocumentSnapshot,
): Promise<ProgressPost[]> => {
  const { docs } = await db
    .collection('posts')
    .where('userId', '==', post.get('userId'))
    .where('journeyId', '==', post.get('journeyId'))
    .select('isStepPrivate', 'happenedAt', 'createdAt', 'mediaFiles')
    .get();

  return docs
    .filter(({ id }) => id !== post.id)
    .map((otherPost) => toEntity<ProgressPost>(otherPost))
    .filter(({ isStepPrivate }) => isStepPrivate !== true);
};

/**
 * Everyone can read how many steps a journey and its owner have, when the last one happened
 * and its photo. Takes a counted post out of all that, as the app does when it deletes one.
 */
export const takeOutOfTotals = async (
  db: Firestore,
  transaction: Transaction,
  post: DocumentSnapshot,
): Promise<void> => {
  const [journey, author] = await transaction.getAll(
    db.collection('journeys').doc(post.get('journeyId')),
    db.collection('users').doc(post.get('userId')),
  );

  if (journey.exists) {
    const { stepsCount, lastStepAt, coverImageUrl } = toJourneyWithoutPost(
      toEntity<Journey>(journey),
      toEntity<ProgressPost>(post),
      await findOtherCountedPosts(db, post),
    );

    transaction.update(journey.ref, {
      stepsCount,
      lastStepAt,
      coverImageUrl: coverImageUrl ?? FieldValue.delete(),
      updatedAt: new Date(),
    });
  }

  if (author.exists) {
    transaction.update(author.ref, { stepsCount: moveCount(author.get('stepsCount'), -1) });
  }
};
