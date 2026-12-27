import { collection, query, where, type QueryConstraint } from 'firebase/firestore';
import type { FirestoreContext } from './FirestoreContext.mts';
import { toJourneySummary } from './journeyMappers.mts';
import type { Journey, JourneySummary } from './types.mts';
import { fetchVisibleEntities } from './visibleEntities.mts';

/** The first `wantedCount` public journeys that are not by hidden people. */
export const fetchPublicJourneys = async (
  ctx: FirestoreContext,
  hiddenUserIds: Set<string>,
  wantedCount: number,
  ...constraints: QueryConstraint[]
): Promise<JourneySummary[]> => {
  const journeys = await fetchVisibleEntities<Journey>(
    query(collection(ctx.db, 'journeys'), where('isPrivate', '==', false), ...constraints),
    (journey) => !hiddenUserIds.has(journey.userId),
    wantedCount,
  );
  return journeys.map(toJourneySummary);
};
