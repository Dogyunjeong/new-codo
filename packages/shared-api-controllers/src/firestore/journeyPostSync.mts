import { collection, doc, getDocsFromServer, query, where } from 'firebase/firestore';
import type { FirestoreContext } from './FirestoreContext.mts';
import { updateDocuments, type PlannedUpdate } from './onlineWrites.mts';
import type { Journey } from './types.mts';

/** Posts are public only while their journey is, so going private hides posts first. */
const orderForPrivacy = (
  journeyUpdate: PlannedUpdate,
  postUpdates: PlannedUpdate[],
  isPrivate: boolean,
): PlannedUpdate[] => {
  if (isPrivate) {
    return [...postUpdates, journeyUpdate];
  }

  return [journeyUpdate, ...postUpdates];
};

/**
 * Save a journey together with the copies its posts hold of its title,
 * category and privacy. Every post is written each time, so saving again
 * repairs an earlier save that stopped halfway.
 */
export const updateJourneyAndItsPosts = async (
  ctx: FirestoreContext,
  journey: Journey,
  journeyChanges: Partial<Journey>,
): Promise<void> => {
  const updatedJourney: Journey = { ...journey, ...journeyChanges };
  const copiedJourneyFields = {
    journeyTitle: updatedJourney.title,
    journeyCategory: updatedJourney.category,
    isPrivate: updatedJourney.isPrivate,
    updatedAt: new Date(),
  };
  const postsOfJourney = query(
    collection(ctx.db, 'posts'),
    where('userId', '==', journey.userId),
    where('journeyId', '==', journey.id),
  );

  const posts = await getDocsFromServer(postsOfJourney);
  const postUpdates = posts.docs.map((post) => ({ ref: post.ref, changes: copiedJourneyFields }));
  const journeyUpdate = { ref: doc(ctx.db, 'journeys', journey.id), changes: { ...journeyChanges } };
  await updateDocuments(ctx, orderForPrivacy(journeyUpdate, postUpdates, updatedJourney.isPrivate));

  // A step added from another device during the save still has the old privacy.
  const missedPosts = await getDocsFromServer(
    query(postsOfJourney, where('isPrivate', '==', !updatedJourney.isPrivate)),
  );
  await updateDocuments(
    ctx,
    missedPosts.docs.map((post) => ({ ref: post.ref, changes: copiedJourneyFields })),
  );
};
