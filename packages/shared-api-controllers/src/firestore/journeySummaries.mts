import { collection, getDocsFromServer, orderBy, query, where } from 'firebase/firestore';
import type { FirestoreContext } from './FirestoreContext.mts';
import { getHiddenUserIds } from './hiddenUsers.mts';
import { getStoredJourney } from './journeyLookups.mts';
import { toJourneySummary, toOwnJourneySummary } from './journeyMappers.mts';
import { snapshotsToEntities } from './mappers.mts';
import { fetchOwnPrivatePosts } from './ownPrivatePosts.mts';
import type { Journey, JourneySummary } from './types.mts';

const fetchJourneysOfUser = async (ctx: FirestoreContext, userId: string): Promise<Journey[]> => {
  const isOwnUser = userId === ctx.getCurrentUid();
  const privacyFilters = isOwnUser ? [] : [where('isPrivate', '==', false)];
  const [snapshot, hiddenUserIds] = await Promise.all([
    getDocsFromServer(
      query(
        collection(ctx.db, 'journeys'),
        ...privacyFilters,
        where('userId', '==', userId),
        orderBy('createdAt', 'desc'),
      ),
    ),
    getHiddenUserIds(ctx),
  ]);

  if (hiddenUserIds.has(userId)) {
    return [];
  }

  return snapshotsToEntities<Journey>(snapshot);
};

const fetchOwnJourneySummaries = async (
  ctx: FirestoreContext,
  uid: string,
): Promise<JourneySummary[]> => {
  const [journeys, ownPrivatePosts] = await Promise.all([
    fetchJourneysOfUser(ctx, uid),
    fetchOwnPrivatePosts(ctx),
  ]);
  return journeys.map((journey) => toOwnJourneySummary(journey, ownPrivatePosts));
};

/**
 * The journeys of a user, newest first. Private ones only when it is the signed-in user, and
 * none when the user is hidden by a block.
 */
export const fetchJourneySummaries = async (
  ctx: FirestoreContext,
  userId: string,
): Promise<JourneySummary[]> => {
  if (userId === ctx.getCurrentUid()) {
    return fetchOwnJourneySummaries(ctx, userId);
  }

  const journeys = await fetchJourneysOfUser(ctx, userId);
  return journeys.map(toJourneySummary);
};

/**
 * Null when the journey no longer exists or its owner is hidden by a block.
 * Throws when it is someone else's private one.
 */
export const fetchJourneySummary = async (
  ctx: FirestoreContext,
  journeyId: string,
): Promise<JourneySummary | null> => {
  const [journey, hiddenUserIds] = await Promise.all([
    getStoredJourney(ctx, journeyId),
    getHiddenUserIds(ctx),
  ]);

  if (!journey || hiddenUserIds.has(journey.userId)) {
    return null;
  }

  if (journey.userId === ctx.getCurrentUid()) {
    return toOwnJourneySummary(journey, await fetchOwnPrivatePosts(ctx));
  }

  return toJourneySummary(journey);
};
