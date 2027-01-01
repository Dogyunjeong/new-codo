import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchJourneySteps } from '../../../../packages/shared-api-controllers/src/firestore/journeySteps.mts';
import { fetchStepsInspiredBy } from '../../../../packages/shared-api-controllers/src/firestore/stepOutcomes.mts';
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

const inJourney = { userId: 'author', journeyId: 'journey' };
const ofStep = inspiredBy('step', 'author');

const storeAnswer = (id: string, userId: string, dayNumber: number): void =>
  storeStep(id, { userId, createdAt: day(dayNumber), ...ofStep });

beforeEach(() => {
  resetServer();
  server.uid = 'reader';
  storeUsers('author', 'reader', 'a', 'b', 'c', 'd', 'blocked');
  storeJourney('journey', { userId: 'author' });
  storeStep('step', { ...inJourney, createdAt: day(1) });
});

const loadOutcome = async () => {
  const steps = await fetchJourneySteps(storedContext, 'journey');
  return steps.find(({ id }) => id === 'step')?.outcome;
};

const loadInspiredIds = async (): Promise<string[]> =>
  (await fetchStepsInspiredBy(storedContext, 'step')).map(({ id }) => id);

describe('what a step led to', () => {
  it('counts each person once and names the latest three', async () => {
    storeAnswer('a1', 'a', 2);
    storeAnswer('b1', 'b', 3);
    storeAnswer('c1', 'c', 4);
    storeAnswer('d1', 'd', 5);
    storeAnswer('a2', 'a', 6);

    const outcome = await loadOutcome();
    expect(outcome?.people.map(({ userId }) => userId)).toEqual(['a', 'd', 'c']);
    expect(outcome?.peopleCount).toBe(4);
    expect(outcome?.latestStep).toMatchObject({ stepId: 'a2', excerpt: 'Words of a2' });
    expect(await loadInspiredIds()).toEqual(['a2', 'd1', 'c1', 'b1', 'a1']);
  });

  it('leaves out the author, private steps, hidden people and deleted accounts', async () => {
    storeBlock('blocked', 'reader');
    storeAnswer('by the author', 'author', 2);
    storeAnswer('by a blocked person', 'blocked', 3);
    storeAnswer('by a deleted account', 'nobody', 4);
    storeStep('private answer', { userId: 'a', createdAt: day(5), ...ofStep, ...privateStep });

    expect(await loadOutcome()).toEqual({ people: [], peopleCount: 0, latestStep: null });
    expect(await loadInspiredIds()).toEqual([]);
  });

  it('is empty for a step that is gone or whose author is hidden', async () => {
    storeAnswer('a1', 'a', 2);
    expect(await fetchStepsInspiredBy(storedContext, 'nothing')).toEqual([]);

    storeBlock('reader', 'author');
    expect(await loadInspiredIds()).toEqual([]);
  });

  it('keeps apart the answers to more steps than fit in one query', async () => {
    const stepIds = Array.from({ length: 31 }, (_, index) => `step${index}`);
    stepIds.forEach((id, index) => {
      storeStep(id, { ...inJourney, createdAt: day(10 + index) });
      storeStep(`answer to ${id}`, {
        userId: 'a',
        createdAt: day(50 + index),
        ...inspiredBy(id, 'author'),
      });
    });

    const [, ...steps] = await fetchJourneySteps(storedContext, 'journey');
    expect(steps.map(({ outcome }) => outcome.latestStep?.stepId)).toEqual(
      stepIds.map((id) => `answer to ${id}`),
    );
  });
});

describe('the steps of a journey', () => {
  beforeEach(() => {
    storeStep('about the past', { ...inJourney, createdAt: day(9), happenedAt: day(0) });
    storeStep('from before the backfill', {
      ...inJourney,
      createdAt: day(4),
      happenedAt: undefined,
    });
    storeStep('secret', { ...inJourney, ...privateStep, createdAt: day(3), likesCount: 1 });
    storeStep('liked', { ...inJourney, createdAt: day(6), likesCount: 1 });
    storeLikes('secret', 'a');
    storeLikes('liked', 'a');
  });

  const loadIds = async (): Promise<string[]> =>
    (await fetchJourneySteps(storedContext, 'journey')).map(({ id }) => id);

  it('starts with the first step, and shows private ones only to the owner', async () => {
    expect(await loadIds()).toEqual([
      'about the past',
      'step',
      'from before the backfill',
      'liked',
    ]);

    server.uid = 'author';
    expect(await loadIds()).toEqual([
      'about the past',
      'step',
      'secret',
      'from before the backfill',
      'liked',
    ]);
  });

  it('keeps steps about the same day in the order in which they were shared', async () => {
    storeStep('shared last', { ...inJourney, createdAt: day(12), happenedAt: day(8) });
    storeStep('shared first', { ...inJourney, createdAt: day(10), happenedAt: day(8) });

    expect((await loadIds()).slice(-2)).toEqual(['shared first', 'shared last']);
  });

  it.each([
    ['the owner', 'author', 6],
    ['someone else', 'reader', 5],
  ])('asks %s for nothing twice', async (_name, uid, stepsCount) => {
    storeJourney('journey', { userId: 'author', stepsCount: 5 });
    server.uid = uid;

    const [firstStep] = await fetchJourneySteps(storedContext, 'journey');
    expect(firstStep.journey?.stepsCount).toBe(stepsCount);
    expect(server.requests.filter((path) => path.startsWith('journeys'))).toEqual([
      'journeys/journey',
    ]);
    // The steps of the journey, and what they led to.
    expect(server.requests.filter((path) => path === 'posts')).toHaveLength(2);
  });

  it('never asks who likes the steps, because only their number shows', async () => {
    server.uid = 'author';
    await fetchJourneySteps(storedContext, 'journey');

    expect(server.requests.filter((path) => /^posts\/.*\/likes$/.test(path))).toEqual([]);
  });

  it('is empty for a missing journey and one hidden by a block, and refuses a private one', async () => {
    expect(await fetchJourneySteps(storedContext, 'nothing')).toEqual([]);

    storeJourney('private journey', { userId: 'author', isPrivate: true });
    await expect(fetchJourneySteps(storedContext, 'private journey')).rejects.toMatchObject({
      code: 'permission-denied',
    });

    storeBlock('author', 'reader');
    expect(await loadIds()).toEqual([]);
  });
});
