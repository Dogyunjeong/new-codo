import FirestoreFeedController from '../../../../packages/shared-api-controllers/src/firestore/FirestoreFeedController.mts';
import { fetchJourneyLine } from '../../../../packages/shared-api-controllers/src/firestore/journeyLine.mts';
import { fetchOwnJourneys } from '../../../../packages/shared-api-controllers/src/firestore/ownJourneys.mts';
import { fetchOwnLastStep } from '../../../../packages/shared-api-controllers/src/firestore/ownLastStep.mts';
import { fetchOwnStepsAround } from '../../../../packages/shared-api-controllers/src/firestore/stepNeighbors.mts';
import { fetchStepOnLine } from '../../../../packages/shared-api-controllers/src/firestore/stepOnLine.mts';
import { fetchStepsInspiredBy } from '../../../../packages/shared-api-controllers/src/firestore/stepOutcomes.mts';
import { setLogLevel } from 'firebase/firestore';
import { afterAll, describe, expect, it } from 'vitest';
import { createUnreachableFirebase } from '../support/unreachableFirebase.mts';

// Failed connections are expected here; without this the SDK logs each of them.
setLogLevel('silent');

const firebase = createUnreachableFirebase();
const feed = new FirestoreFeedController(firebase);

afterAll(() => firebase.dispose());

const reads: [string, () => Promise<unknown>][] = [
  ['the for-you stories', () => feed.getForYouStories()],
  ['the following stories', () => feed.getFollowingStories()],
  ['a step on its line', () => fetchStepOnLine(firebase, 'step')],
  ['the line of a journey', () => fetchJourneyLine(firebase, 'journey')],
  ['the own last step', () => fetchOwnLastStep(firebase)],
  ['the own steps around a new one', () => fetchOwnStepsAround(firebase, 'journey')],
  ['the steps inspired by a step', () => fetchStepsInspiredBy(firebase, 'step')],
  ['the own journeys', () => fetchOwnJourneys(firebase)],
];

describe.concurrent('without a connection', () => {
  it.each(reads)('loading %s fails instead of looking empty', async (_name, load) => {
    await expect(load()).rejects.toMatchObject({ code: 'unavailable' });
  });
});
