import { collection, doc, increment, runTransaction } from 'firebase/firestore';
import { requireUid, type FirestoreContext } from './FirestoreContext.mts';
import { getStoredJourney } from './journeyLookups.mts';
import { updateJourneyAndItsPosts } from './journeyPostSync.mts';
import { commitWrites } from './onlineWrites.mts';
import { toSearchKey } from './searchText.mts';
import {
  DEFAULT_JOURNEY_CATEGORY,
  type CreateJourneyRequest,
  type Journey,
  type UpdateJourneyRequest,
} from './types.mts';

/** Save a new journey of the signed-in user, and count it in their profile. */
export const saveNewJourney = async (
  ctx: FirestoreContext,
  request: CreateJourneyRequest,
): Promise<Journey> => {
  const uid = requireUid(ctx);
  const journeyRef = doc(collection(ctx.db, 'journeys'));
  const now = new Date();

  const journey: Journey = {
    id: journeyRef.id,
    userId: uid,
    title: request.title,
    titleLower: toSearchKey(request.title),
    description: request.description,
    category: request.category ?? DEFAULT_JOURNEY_CATEGORY,
    community: request.community ?? null,
    emoji: request.emoji,
    color: request.color,
    isPrivate: request.isPrivate ?? false,
    stepsCount: 0,
    lastStepAt: null,
    createdAt: now,
    updatedAt: now,
  };

  await runTransaction(ctx.db, async (transaction) => {
    const savedJourney = await transaction.get(journeyRef);

    // An earlier try was saved, but its answer got lost.
    if (savedJourney.exists()) {
      return;
    }

    transaction.set(journeyRef, journey);
    transaction.update(doc(ctx.db, 'users', uid), { journeysCount: increment(1) });
  });

  return journey;
};

/**
 * Save the changed fields of a journey, also in the copies its posts hold of them. Returns
 * the journey as it is stored then: null when it was deleted meanwhile.
 */
export const saveJourneyChanges = async (
  ctx: FirestoreContext,
  journeyId: string,
  request: UpdateJourneyRequest,
): Promise<Journey | null> => {
  const journey = await getStoredJourney(ctx, journeyId);

  if (!journey) {
    throw new Error('Journey not found');
  }

  // Left-out fields must keep their value, so drop them before merging. Null stays: it takes
  // the journey out of its community.
  const requestedChanges = Object.fromEntries(
    Object.entries(request).filter(([, value]) => value !== undefined),
  ) as UpdateJourneyRequest;
  const title = requestedChanges.title ?? journey.title;
  const journeyChanges: Partial<Journey> = {
    ...requestedChanges,
    titleLower: toSearchKey(title),
    updatedAt: new Date(),
  };
  const isCopiedToPosts =
    'title' in requestedChanges ||
    'category' in requestedChanges ||
    'community' in requestedChanges ||
    'isPrivate' in requestedChanges;

  if (isCopiedToPosts) {
    await updateJourneyAndItsPosts(ctx, journey, journeyChanges);
    return getStoredJourney(ctx, journeyId);
  }

  await commitWrites(ctx, (transaction) => {
    transaction.update(doc(ctx.db, 'journeys', journeyId), journeyChanges);
  });
  return getStoredJourney(ctx, journeyId);
};
