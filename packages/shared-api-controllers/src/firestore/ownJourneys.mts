import { collection, getDocsFromServer, limit, orderBy, query, where } from 'firebase/firestore';
import { requireUid, type FirestoreContext } from './FirestoreContext.mts';
import { getHiddenUserIds, toVisiblePosts } from './hiddenUsers.mts';
import { buildJourneyLineSteps } from './journeyLineSteps.mts';
import { toOwnJourneySummary } from './journeyMappers.mts';
import { fetchPostsQuotingMe, pickLatestAnswers } from './latestAnswers.mts';
import { snapshotsToEntities } from './mappers.mts';
import { fetchOwnPrivatePosts } from './ownPrivatePosts.mts';
import { fetchPosts, latestStepsFirst } from './postQueries.mts';
import { toStepMark } from './stepExcerpts.mts';
import type { Journey, OwnJourney, ProgressPost } from './types.mts';

const LATEST_STEPS_SHOWN = 12;

/** Newest first, so journeys without steps stand in that order. */
const fetchStoredOwnJourneys = async (ctx: FirestoreContext): Promise<Journey[]> => {
  const snapshot = await getDocsFromServer(
    query(
      collection(ctx.db, 'journeys'),
      where('userId', '==', requireUid(ctx)),
      orderBy('createdAt', 'desc'),
    ),
  );
  return snapshotsToEntities<Journey>(snapshot);
};

/** Latest first. */
const fetchLatestOwnPosts = async (
  ctx: FirestoreContext,
  journeyId: string,
): Promise<ProgressPost[]> =>
  fetchPosts(
    ctx,
    where('userId', '==', requireUid(ctx)),
    where('journeyId', '==', journeyId),
    ...latestStepsFirst,
    limit(LATEST_STEPS_SHOWN),
  );

const compareLastStepFirst = (journeyA: OwnJourney, journeyB: OwnJourney): number =>
  (journeyB.lastStepAt?.getTime() ?? 0) - (journeyA.lastStepAt?.getTime() ?? 0);

/**
 * The journeys of the signed-in user with their private steps: the one with the latest
 * step first, those without steps last.
 */
export const fetchOwnJourneys = async (ctx: FirestoreContext): Promise<OwnJourney[]> => {
  const [journeys, ownPrivatePosts, postsQuotingMe, hiddenUserIds] = await Promise.all([
    fetchStoredOwnJourneys(ctx),
    fetchOwnPrivatePosts(ctx),
    fetchPostsQuotingMe(ctx),
    getHiddenUserIds(ctx),
  ]);
  const [latestPostsPerJourney, answersByJourneyId] = await Promise.all([
    Promise.all(journeys.map(({ id }) => fetchLatestOwnPosts(ctx, id))),
    pickLatestAnswers(ctx, postsQuotingMe, hiddenUserIds),
  ]);
  const lastPosts = toVisiblePosts(
    latestPostsPerJourney.flatMap((latestPosts) => latestPosts.slice(0, 1)),
    hiddenUserIds,
  );
  const lastSteps = await buildJourneyLineSteps(ctx, lastPosts, {
    hiddenUserIds,
    postsWithShownLikers: lastPosts,
    loadedJourneyData: { journeys, ownPrivatePosts },
  });
  const lastStepsById = new Map(lastSteps.map((step) => [step.id, step]));

  return journeys
    .map((journey, index): OwnJourney => {
      const latestPosts = latestPostsPerJourney[index];

      return {
        ...toOwnJourneySummary(journey, ownPrivatePosts),
        latestSteps: latestPosts.map(toStepMark).reverse(),
        lastStep: lastStepsById.get(latestPosts[0]?.id) ?? null,
        latestAnswer: answersByJourneyId.get(journey.id) ?? null,
      };
    })
    .sort(compareLastStepFirst);
};
