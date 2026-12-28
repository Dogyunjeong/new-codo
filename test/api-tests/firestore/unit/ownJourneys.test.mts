import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchOwnJourneys } from '../../../../packages/shared-api-controllers/src/firestore/ownJourneys.mts';
import type { OwnJourney } from '../../../../packages/shared-api-controllers/src/firestore/types.mts';
import { resetServer, server, storedContext } from '../support/storedDocuments.mts';
import {
  day,
  inspiredBy,
  privateStep,
  storeBlock,
  storeJourney,
  storeLikes,
  storeStep,
  storeUsers,
} from '../support/storedSteps.mts';

vi.mock('firebase/firestore', async (importOriginal) => {
  const { readFromStoredDocuments } = await import('../support/storedDocuments.mts');
  return readFromStoredDocuments(await importOriginal());
});

const inRuns = { userId: 'me', journeyId: 'runs' };

beforeEach(() => {
  resetServer();
  server.uid = 'me';
  storeUsers('me', 'a', 'blocked');
  storeJourney('runs', { userId: 'me', stepsCount: 1, lastStepAt: day(1) });
  storeStep('run', { ...inRuns, createdAt: day(1) });
});

const loadJourney = async (journeyId: string): Promise<OwnJourney | undefined> =>
  (await fetchOwnJourneys(storedContext)).find(({ id }) => id === journeyId);

describe('my journeys', () => {
  it('starts with the one with the latest step, also a private one, and ends without steps', async () => {
    storeJourney('empty', { userId: 'me', createdAt: day(20) });
    storeJourney('walks', { userId: 'me', stepsCount: 1, lastStepAt: day(3) });
    storeJourney('of someone else', { userId: 'a', lastStepAt: day(30) });
    storeStep('walk', { userId: 'me', journeyId: 'walks', createdAt: day(3) });
    storeStep('secret run', { ...inRuns, ...privateStep, createdAt: day(4) });

    const journeys = await fetchOwnJourneys(storedContext);
    expect(journeys.map(({ id }) => id)).toEqual(['runs', 'walks', 'empty']);
    expect(journeys[0]).toMatchObject({
      stepsCount: 2,
      lastStepAt: day(4),
      lastStep: { id: 'secret run' },
    });
    expect(journeys[2]).toMatchObject({ latestSteps: [], lastStep: null, latestAnswer: null });
  });

  it('holds the last 12 steps, oldest first, and everything about the last one', async () => {
    Array.from({ length: 13 }, (_, index) =>
      storeStep(`run ${index}`, { ...inRuns, createdAt: day(index + 2), likesCount: 1 }),
    );
    storeLikes('run 12', 'a');

    const journey = await loadJourney('runs');
    expect(journey?.latestSteps.map(({ stepId }) => stepId)).toEqual(
      Array.from({ length: 12 }, (_, index) => `run ${index + 1}`),
    );
    expect(journey?.lastStep).toMatchObject({ id: 'run 12', likedBy: [{ userId: 'a' }] });
    expect(server.requests.filter((path) => /^posts\/.*\/likes$/.test(path))).toEqual([
      'posts/run 12/likes',
    ]);
  });

  it('asks for the journeys and the private steps only once', async () => {
    storeJourney('walks', { userId: 'me' });
    storeStep('walk', { userId: 'me', journeyId: 'walks', createdAt: day(3) });
    storeStep('secret run', { ...inRuns, ...privateStep, createdAt: day(4) });

    const journey = await loadJourney('runs');
    expect(journey?.lastStep?.journey).toMatchObject({ stepsCount: 2, lastStepAt: day(4) });
    expect(server.requests.filter((path) => path.startsWith('journeys'))).toEqual(['journeys']);
    // Private steps, answers to me, the latest steps of both journeys, and what those led to.
    expect(server.requests.filter((path) => path === 'posts')).toHaveLength(5);
  });

  it('is empty for someone who has none', async () => {
    server.uid = 'a';

    expect(await fetchOwnJourneys(storedContext)).toEqual([]);
  });
});

describe('the latest answer to a journey', () => {
  const storeAnswer = (id: string, userId: string, dayNumber: number, stepId: unknown): void =>
    storeStep(id, {
      userId,
      createdAt: day(dayNumber),
      ...inspiredBy(stepId as string, 'me'),
    });

  it('is the newest step of someone else that one of its steps inspired', async () => {
    storeStep('second-run', { ...inRuns, createdAt: day(2) });
    storeAnswer('older', 'a', 5, 'second-run');
    storeAnswer('newer', 'a', 6, 'run');
    storeAnswer('mine', 'me', 7, 'run');

    expect((await loadJourney('runs'))?.latestAnswer).toMatchObject({
      ownStep: { stepId: 'run' },
      answer: { stepId: 'newer', author: { userId: 'a' } },
    });
  });

  it('leaves out hidden people and deleted accounts', async () => {
    storeBlock('me', 'blocked');
    storeAnswer('by a blocked person', 'blocked', 5, 'run');
    storeAnswer('by a deleted account', 'nobody', 6, 'run');

    expect((await loadJourney('runs'))?.latestAnswer).toBeNull();
  });

  it.each(['', 'a/b', '..', '__name__', 5, null, undefined, { id: 'run' }, 'step-of-a', 'gone'])(
    'survives an answer to %j, which is no step of mine',
    async (stepId) => {
      storeStep('step-of-a', { userId: 'a', createdAt: day(1) });
      storeAnswer('honest', 'a', 5, 'run');
      storeAnswer('forged', 'a', 6, stepId);

      expect((await loadJourney('runs'))?.latestAnswer?.answer.stepId).toBe('honest');
    },
  );
});
