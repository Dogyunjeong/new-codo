import { collection, getDocsFromServer, limit, orderBy, query, where } from 'firebase/firestore';
import { requireUid, type FirestoreContext } from './FirestoreContext.mts';
import { getHiddenUserIds, toVisiblePosts } from './hiddenUsers.mts';
import { toOwnJourneySummary } from './journeyMappers.mts';
import { fetchPostsQuotingMe, pickLatestAnswers } from './latestAnswers.mts';
import { snapshotsToEntities } from './mappers.mts';
import { fetchOwnPrivatePosts } from './ownPrivatePosts.mts';
import { fetchPosts, latestStepsFirst } from './postQueries.mts';
import { buildStepsWithOutcome } from './stepsWithOutcome.mts';
import type { Journey, OwnJourney, ProgressPost } from './types.mts';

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

const fetchLastOwnPosts = async (
  ctx: FirestoreContext,
  journeyId: string,
): Promise<ProgressPost[]> =>
  fetchPosts(
    ctx,
    where('userId', '==', requireUid(ctx)),
    where('journeyId', '==', journeyId),
    ...latestStepsFirst,
    limit(1),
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
  const [lastPostsPerJourney, answersByJourneyId] = await Promise.all([
    Promise.all(journeys.map(({ id }) => fetchLastOwnPosts(ctx, id))),
    pickLatestAnswers(ctx, postsQuotingMe, hiddenUserIds),
  ]);
  const lastPosts = toVisiblePosts(lastPostsPerJourney.flat(), hiddenUserIds);
  const lastSteps = await buildStepsWithOutcome(ctx, lastPosts, {
    hiddenUserIds,
    loadedJourneyData: { journeys, ownPrivatePosts },
  });
  const lastStepsById = new Map(lastSteps.map((step) => [step.id, step]));

  return journeys
    .map(
      (journey, index): OwnJourney => ({
        ...toOwnJourneySummary(journey, ownPrivatePosts),
        lastStep: lastStepsById.get(lastPostsPerJourney[index][0]?.id) ?? null,
        latestAnswer: answersByJourneyId.get(journey.id) ?? null,
      }),
    )
    .sort(compareLastStepFirst);
};
