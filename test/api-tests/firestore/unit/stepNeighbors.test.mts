import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchOwnLastStep } from '../../../../packages/shared-api-controllers/src/firestore/ownLastStep.mts';
import { fetchOwnStepsAround } from '../../../../packages/shared-api-controllers/src/firestore/stepNeighbors.mts';
import { fetchStepOnLine } from '../../../../packages/shared-api-controllers/src/firestore/stepOnLine.mts';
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

beforeEach(() => {
  resetServer();
  storeUsers('author', 'reader', 'other');
  storeJourney('journey', { userId: 'author' });
  storeStep('first', { ...inJourney, createdAt: day(1) });
  storeStep('secret', { ...inJourney, ...privateStep, createdAt: day(2) });
  storeStep('middle', { ...inJourney, createdAt: day(3) });
  storeStep('last', { ...inJourney, createdAt: day(5) });
  storeStep('elsewhere', { userId: 'author', journeyId: 'other journey', createdAt: day(4) });
});

const getNeighborIds = async (stepId: string): Promise<(string | undefined)[]> => {
  const step = await fetchStepOnLine(storedContext, stepId);
  return [step?.previousStep?.stepId, step?.nextStep?.stepId];
};

describe('the steps around a step', () => {
  it('leaves out private steps for other people, and shows them to the author', async () => {
    server.uid = 'reader';
    expect(await getNeighborIds('middle')).toEqual(['first', 'last']);

    server.uid = 'author';
    expect(await getNeighborIds('middle')).toEqual(['secret', 'last']);
    expect(await getNeighborIds('secret')).toEqual(['first', 'middle']);
  });

  it('has nothing before the first step and after the last one', async () => {
    server.uid = 'reader';

    expect(await getNeighborIds('first')).toEqual([undefined, 'middle']);
    expect(await getNeighborIds('last')).toEqual(['middle', undefined]);
  });

  it('goes by the day a step is about, and then by when it was shared', async () => {
    server.uid = 'reader';
    storeStep('shared late', { ...inJourney, createdAt: day(9), happenedAt: day(3) });

    expect(await getNeighborIds('shared late')).toEqual(['middle', 'last']);
    expect(await getNeighborIds('middle')).toEqual(['first', 'shared late']);
  });

  it('tells enough about a neighbour to stand alone', async () => {
    server.uid = 'reader';
    storeStep('last', {
      ...inJourney,
      createdAt: day(5),
      content: 'x'.repeat(300),
      moment: 'down',
      isMilestone: true,
    });

    expect((await fetchStepOnLine(storedContext, 'middle'))?.nextStep).toEqual({
      stepId: 'last',
      author: { userId: 'author', username: 'author', displayName: 'Name of author' },
      excerpt: `${'x'.repeat(120)}…`,
      hasPhotos: false,
      moment: 'down',
      isMilestone: true,
      isPrivate: false,
      happenedAt: day(5),
    });
  });

  it('shows an old step that names no journey alone', async () => {
    server.uid = 'reader';
    storeStep('old', { userId: 'author', createdAt: day(1) });

    expect(await getNeighborIds('old')).toEqual([undefined, undefined]);
  });
});

describe('opening a step', () => {
  it('is null for a missing step and for an author hidden by a block', async () => {
    server.uid = 'reader';
    expect(await fetchStepOnLine(storedContext, 'nothing')).toBeNull();

    storeBlock('author', 'reader');
    expect(await fetchStepOnLine(storedContext, 'first')).toBeNull();
  });

  it('refuses the private step of someone else', async () => {
    server.uid = 'reader';

    await expect(fetchStepOnLine(storedContext, 'secret')).rejects.toMatchObject({
      code: 'permission-denied',
    });
  });

  it('names three people who like it, without the reader, the author and those not shown', async () => {
    server.uid = 'reader';
    storeUsers('a', 'b', 'c', 'd', 'blocked');
    storeBlock('reader', 'blocked');
    storeStep('first', { ...inJourney, createdAt: day(1), likesCount: 8 });
    storeLikes('first', 'a', 'b', 'c', 'd', 'author', 'reader', 'blocked', 'deleted account');

    const step = await fetchStepOnLine(storedContext, 'first');
    expect(step?.likedBy.map(({ userId }) => userId)).toEqual(['d', 'c', 'b']);
    expect(step?.isLikedByMe).toBe(true);
  });

  it('asks for likes only when there are any', async () => {
    server.uid = 'reader';

    expect((await fetchStepOnLine(storedContext, 'first'))?.likedBy).toEqual([]);
    expect(server.requests).not.toContain('posts/first/likes');
  });
});

describe('the own step that happened last', () => {
  it('goes by the day it is about, not by when it was shared, and can be private', async () => {
    server.uid = 'author';
    storeStep('today', { ...inJourney, ...privateStep, createdAt: day(8) });
    storeStep('about the past', { ...inJourney, createdAt: day(9), happenedAt: day(3) });
    storeStep('answer', { userId: 'other', createdAt: day(10), ...inspiredBy('today', 'author') });

    expect(await fetchOwnLastStep(storedContext)).toMatchObject({
      id: 'today',
      previousStep: { stepId: 'last' },
      outcome: { peopleCount: 1 },
    });
  });

  it('is null for someone without steps', async () => {
    server.uid = 'reader';

    expect(await fetchOwnLastStep(storedContext)).toBeNull();
  });
});

describe('the own steps around a new one', () => {
  const getIdsAround = async (happenedAt?: Date): Promise<(string | undefined)[]> => {
    const { previousStep, nextStep } = await fetchOwnStepsAround(
      storedContext,
      'journey',
      happenedAt,
    );
    return [previousStep?.stepId, nextStep?.stepId];
  };

  it('puts it at the end, or on the picked day', async () => {
    server.uid = 'author';

    expect(await getIdsAround()).toEqual(['last', undefined]);
    expect(await getIdsAround(day(4))).toEqual(['middle', 'last']);
    expect(await getIdsAround(day(-3))).toEqual([undefined, 'first']);
  });

  it('finds nothing in the journey of someone else', async () => {
    server.uid = 'reader';

    expect(await getIdsAround()).toEqual([undefined, undefined]);
  });

  it('refuses a day that is still to come', async () => {
    server.uid = 'author';
    const inTwoDays = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);

    await expect(getIdsAround(inTwoDays)).rejects.toThrow('future');
  });
});
