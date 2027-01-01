import type { UpdateJourneyRequest } from '@base/shared-types';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import FirestorePostController from '../../../../packages/shared-api-controllers/src/firestore/FirestorePostController.mts';
import FirestoreProfileController from '../../../../packages/shared-api-controllers/src/firestore/FirestoreProfileController.mts';
import { stepRequest } from '../support/journeyWithStep.mts';
import { resetServer, server, storedContext } from '../support/storedDocuments.mts';
import {
  day,
  inspiredBy,
  privateStep,
  storeJourney,
  storeStep,
  storeUsers,
} from '../support/storedSteps.mts';
import { expectDocumentsToAgree, storeRightTotals } from '../support/storedTotals.mts';
import {
  loseConnectionAfter,
  removeTransactionHooks,
  transactionHooks,
} from '../support/storedTransactions.mts';

vi.mock('firebase/firestore', async (importOriginal) => {
  const { readAndWriteStoredDocuments } = await import('../support/storedTransactions.mts');
  return readAndWriteStoredDocuments(await importOriginal());
});

// So that a journey of a few steps already needs more than one transaction.
vi.mock(
  '../../../../packages/shared-api-controllers/src/firestore/chunks.mts',
  async (importOriginal) => ({ ...(await importOriginal<object>()), MAX_BATCH_WRITES: 2 }),
);

const posts = new FirestorePostController(storedContext);
const profiles = new FirestoreProfileController(storedContext);

const getPost = (id: string) => server.documents.get(`posts/${id}`);
const getJourney = (id: string) => server.documents.get(`journeys/${id}`);
const getTotals = (journeyId: string) => {
  const { stepsCount, lastStepAt } = getJourney(journeyId) ?? {};
  return { stepsCount, lastStepAt };
};

const inRuns = { userId: 'me', journeyId: 'runs' };

const storeRuns = (isPrivate: boolean): void => {
  storeJourney('runs', { userId: 'me', isPrivate });
  storeStep('run', { ...inRuns, isPrivate, createdAt: day(1) });
  storeStep('secret', { ...inRuns, ...privateStep, createdAt: day(2) });
};

beforeEach(() => {
  resetServer();
  removeTransactionHooks();
  server.uid = 'me';
  storeUsers('me', 'other');
  storeStep('of-other', { userId: 'other', createdAt: day(1) });
});

describe('making a journey private', () => {
  beforeEach(() => storeRuns(false));

  it('hides all its steps and leaves the totals and the choice for each step alone', async () => {
    storeRightTotals();
    const totals = getTotals('runs');
    await profiles.updateJourney('runs', { isPrivate: true });

    expect(getPost('run')).toMatchObject({ isPrivate: true, isStepPrivate: false });
    expect(getPost('secret')).toMatchObject({ isPrivate: true, isStepPrivate: true });
    expect(getTotals('runs')).toEqual(totals);
    expectDocumentsToAgree();
  });

  it('removes the words of its steps from public steps, also when it is done again', async () => {
    const storeQuote = (): void =>
      storeStep('answer', { userId: 'other', createdAt: day(3), ...inspiredBy('run', 'me') });
    storeQuote();
    await profiles.updateJourney('runs', { isPrivate: true });
    expect(getPost('answer')).not.toHaveProperty('inspiredBy');

    storeQuote();
    await profiles.updateJourney('runs', { isPrivate: true });
    expect(getPost('answer')).not.toHaveProperty('inspiredBy');
  });

  it('hides the steps first, and can go on after it stopped halfway', async () => {
    storeStep('second run', { ...inRuns, createdAt: day(3) });
    storeRightTotals();
    loseConnectionAfter(1);
    await expect(profiles.updateJourney('runs', { isPrivate: true })).rejects.toThrow(
      'connection lost',
    );
    expect(getPost('run')?.isPrivate).toBe(true);
    expect(getJourney('runs')?.isPrivate).toBe(false);

    await profiles.updateJourney('runs', { isPrivate: true });
    expectDocumentsToAgree();
  });

  it('also hides a step that was added meanwhile, with the words in other steps', async () => {
    storeRightTotals();
    transactionHooks.beforeNext = async () => {
      await posts.createStep(stepRequest('runs', { stepId: 'added' }));
      storeStep('answer', { userId: 'other', createdAt: day(3), ...inspiredBy('added', 'me') });
    };
    await profiles.updateJourney('runs', { isPrivate: true });

    expect(getPost('added')?.isPrivate).toBe(true);
    expect(getPost('answer')).not.toHaveProperty('inspiredBy');
    expectDocumentsToAgree();
  });
});

describe('opening a journey', () => {
  beforeEach(() => storeRuns(true));

  it('opens only the steps that are not private themselves', async () => {
    storeRightTotals();
    const totals = getTotals('runs');
    await profiles.updateJourney('runs', { isPrivate: false });

    expect(getPost('run')).toMatchObject({ isPrivate: false });
    expect(getPost('secret')).toMatchObject({ isPrivate: true, isStepPrivate: true });
    expect(getTotals('runs')).toEqual(totals);
    expectDocumentsToAgree();
  });

  it('writes no step twice, unless it was added meanwhile', async () => {
    // One transaction for the journey and a step, and one for the other step.
    loseConnectionAfter(2);
    await expect(profiles.updateJourney('runs', { isPrivate: false })).resolves.toBeDefined();
  });

  it.each([
    ['drops', 'a step in it that stays private', inspiredBy('secret', 'me')],
    ['drops', 'an own step in another private journey', inspiredBy('swim', 'me')],
    ['drops', 'a private step of someone else', inspiredBy('hidden', 'other')],
    ['drops', 'a deleted step', inspiredBy('gone', 'other')],
    ['drops', 'something that cannot be a step', inspiredBy('a/b', 'other')],
    ['keeps', 'a step in it that opens too', inspiredBy('run', 'me')],
    ['keeps', 'a public step', inspiredBy('of-other', 'other')],
  ])('%s a quote of %s', async (outcome, _name, quote) => {
    storeStep('swim', { userId: 'me', journeyId: 'swims', isPrivate: true, createdAt: day(1) });
    storeStep('hidden', { userId: 'other', ...privateStep, createdAt: day(1) });
    storeStep('quoting', { ...inRuns, isPrivate: true, createdAt: day(3), ...quote });
    await profiles.updateJourney('runs', { isPrivate: false });

    expect(getPost('quoting')).toMatchObject({ isPrivate: false });
    expect(Boolean(getPost('quoting')?.inspiredBy)).toBe(outcome === 'keeps');
  });

  it('drops a quote in the same write that opens the step around it', async () => {
    storeStep('quoting', {
      ...inRuns,
      isPrivate: true,
      createdAt: day(3),
      ...inspiredBy('secret', 'me'),
    });
    // The journey and its steps take two transactions. Whatever comes after them is too late.
    loseConnectionAfter(2);
    await profiles.updateJourney('runs', { isPrivate: false }).catch(() => undefined);

    expect(getPost('quoting')).toMatchObject({ isPrivate: false });
    expect(getPost('quoting')).not.toHaveProperty('inspiredBy');
  });

  // The one who hides or deletes it cannot find the quote yet, because it is not public.
  it.each([
    [
      'becomes private',
      () => storeStep('of-other', { userId: 'other', ...privateStep, createdAt: day(1) }),
    ],
    ['is deleted', () => void server.documents.delete('posts/of-other')],
  ])('drops the quote of a public step that %s just then', async (_name, change) => {
    storeStep('quoting', {
      ...inRuns,
      isPrivate: true,
      createdAt: day(3),
      ...inspiredBy('of-other', 'other'),
    });
    transactionHooks.beforeNext = async () => change();
    await profiles.updateJourney('runs', { isPrivate: false });

    expect(getPost('quoting')).toMatchObject({ isPrivate: false });
    expect(getPost('quoting')).not.toHaveProperty('inspiredBy');
  });

  it('opens the journey first, and can go on after it stopped halfway', async () => {
    storeStep('second run', { ...inRuns, isPrivate: true, createdAt: day(3) });
    storeRightTotals();
    loseConnectionAfter(1);
    await expect(profiles.updateJourney('runs', { isPrivate: false })).rejects.toThrow(
      'connection lost',
    );
    expect(getJourney('runs')?.isPrivate).toBe(false);
    expect(getPost('second run')?.isPrivate).toBe(true);

    await profiles.updateJourney('runs', { isPrivate: false });
    expectDocumentsToAgree();
  });

  it('leaves the quote in a step that stays private', async () => {
    storeStep('secret', {
      ...inRuns,
      ...privateStep,
      ...inspiredBy('run', 'me'),
      createdAt: day(2),
    });
    storeStep('another', {
      ...inRuns,
      ...privateStep,
      ...inspiredBy('secret', 'me'),
      createdAt: day(3),
    });
    await profiles.updateJourney('runs', { isPrivate: false });

    expect(getPost('secret')).toHaveProperty('inspiredBy');
    expect(getPost('another')).toHaveProperty('inspiredBy');
  });

  it('also opens a step that was added meanwhile, but not a private one', async () => {
    storeRightTotals();
    transactionHooks.beforeNext = async () => {
      await posts.createStep(stepRequest('runs', { stepId: 'added' }));
      await posts.createStep(stepRequest('runs', { stepId: 'added secret', isPrivate: true }));
    };
    await profiles.updateJourney('runs', { isPrivate: false });

    expect(getPost('added')?.isPrivate).toBe(false);
    expect(getPost('added secret')?.isPrivate).toBe(true);
    expectDocumentsToAgree();
  });
});

describe('renaming a public journey', () => {
  it.each<[string, UpdateJourneyRequest]>([
    ['by itself', { title: 'Evening runs' }],
    // After a lost connection, the app also sends what may not have changed.
    ['together with its privacy', { title: 'Evening runs', isPrivate: false }],
  ])('%s leaves the privacy of every step and the quotes alone', async (_name, request) => {
    storeRuns(false);
    storeStep('quoting', { ...inRuns, createdAt: day(3), ...inspiredBy('gone', 'other') });
    storeRightTotals();
    await profiles.updateJourney('runs', request);

    ['run', 'secret', 'quoting'].forEach((id) =>
      expect(getPost(id)?.journeyTitle).toBe('Evening runs'),
    );
    expect(getPost('run')).toMatchObject({ isPrivate: false, isStepPrivate: false });
    expect(getPost('secret')).toMatchObject({ isPrivate: true, isStepPrivate: true });
    expect(getPost('quoting')).toHaveProperty('inspiredBy');
    expectDocumentsToAgree();
  });
});

describe('an old journey that does not say who can see it', () => {
  beforeEach(() => {
    storeJourney('old', { userId: 'me', isPrivate: undefined });
    storeStep('swim', { userId: 'me', journeyId: 'old', isPrivate: true, createdAt: day(1) });
  });

  it('is shown as private, because nobody else can read it', async () => {
    expect(await profiles.getJourneySummary('old')).toMatchObject({ isPrivate: true });
    expect(await profiles.getJourneySummaries('me')).toMatchObject([{ isPrivate: true }]);
    expect((await posts.getStep('swim'))?.journey).toMatchObject({ isPrivate: true });
  });

  it('keeps its steps private when it gets another name', async () => {
    await profiles.updateJourney('old', { title: 'Long swims' });

    expect(getPost('swim')).toMatchObject({ isPrivate: true, journeyTitle: 'Long swims' });
  });
});
