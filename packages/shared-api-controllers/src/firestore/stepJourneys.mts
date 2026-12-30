import { doc } from 'firebase/firestore';
import { getEntityIfReadable } from './documentLookups.mts';
import type { FirestoreContext } from './FirestoreContext.mts';
import { withOwnPrivatePosts } from './journeyMappers.mts';
import { fetchOwnPrivatePosts } from './ownPrivatePosts.mts';
import type { Journey, ProgressPost } from './types.mts';

/** What the caller has loaded already, so that nobody asks the server for it again. */
export interface LoadedJourneyData {
  /** As they are stored. Other journeys of the posts are looked up. */
  journeys?: Journey[];
  /** Must hold all own private steps of every own journey among the posts. */
  ownPrivatePosts?: ProgressPost[];
}

const getOwnPrivatePosts = async (
  ctx: FirestoreContext,
  posts: ProgressPost[],
  loadedPrivatePosts: ProgressPost[] | undefined,
): Promise<ProgressPost[]> => {
  if (loadedPrivatePosts) {
    return loadedPrivatePosts;
  }

  const uid = ctx.getCurrentUid();
  const hasOwnPosts = posts.some(({ userId }) => userId === uid);

  return hasOwnPosts ? fetchOwnPrivatePosts(ctx) : [];
};

/** The journeys of the posts by journey id. The own ones also count the own private steps. */
export const getJourneysById = async (
  ctx: FirestoreContext,
  posts: ProgressPost[],
  { journeys: loadedJourneys = [], ownPrivatePosts: loadedPrivatePosts }: LoadedJourneyData,
): Promise<Map<string, Journey>> => {
  const loadedJourneyIds = new Set(loadedJourneys.map(({ id }) => id));
  const missingJourneyIds = [...new Set(posts.map(({ journeyId }) => journeyId))].filter(
    (journeyId) => journeyId && !loadedJourneyIds.has(journeyId),
  );
  const [missingJourneys, ownPrivatePosts] = await Promise.all([
    Promise.all(
      missingJourneyIds.map((journeyId) =>
        getEntityIfReadable<Journey>(doc(ctx.db, 'journeys', journeyId)),
      ),
    ),
    getOwnPrivatePosts(ctx, posts, loadedPrivatePosts),
  ]);
  const readableJourneys = [...loadedJourneys, ...missingJourneys].filter(
    (journey): journey is Journey => journey !== null,
  );

  return new Map(
    readableJourneys.map((journey) => [journey.id, withOwnPrivatePosts(journey, ownPrivatePosts)]),
  );
};
