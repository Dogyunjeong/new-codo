import { doc, getDoc } from 'firebase/firestore';
import type { FirestoreContext } from './FirestoreContext.mts';
import { snapshotToEntity } from './mappers.mts';
import type { Journey } from './types.mts';

export const getStoredJourney = async (
  ctx: FirestoreContext,
  journeyId: string,
): Promise<Journey | null> =>
  snapshotToEntity<Journey>(await getDoc(doc(ctx.db, 'journeys', journeyId)));
