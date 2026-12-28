import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ACCOUNT_DELETION_STEPS } from '../../../../packages/shared-api-controllers/src/firestore/accountDeletionSteps.mts';
import FirestorePostController from '../../../../packages/shared-api-controllers/src/firestore/FirestorePostController.mts';
import FirestoreProfileController from '../../../../packages/shared-api-controllers/src/firestore/FirestoreProfileController.mts';
import { stepRequest } from '../support/journeyWithStep.mts';
import { toPhotos, toPhotoUrl } from '../support/photos.mts';
import { resetServer, server, storedContext } from '../support/storedDocuments.mts';
import {
  day,
  inspiredBy,
  privateStep,
  storeJourney,
  storeLikes,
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

const deletedFiles = vi.hoisted(() => [] as string[]);

vi.mock('firebase/storage', () => ({
  ref: (_storage: unknown, storageKey: string) => storageKey,
  deleteObject: async (storageKey: string) => {
    deletedFiles.push(storageKey);
  },
}));

// So that a journey of a few steps already needs more than one transaction.
vi.mock(
  '../../../../packages/shared-api-controllers/src/firestore/chunks.mts',
  async (importOriginal) => ({ ...(await importOriginal<object>()), MAX_BATCH_WRITES: 2 }),
);

const posts = new FirestorePostController(storedContext);
const profiles = new FirestoreProfileController(storedContext);

const getPost = (id: string) => server.documents.get(`posts/${id}`);
const getJourney = (id: string) => server.documents.get(`journeys/${id}`);
const getUser = () => server.documents.get('users/me');

/** How many steps are left that others may know about. */
const countStoredSteps = (): number =>
  [...server.documents].filter(
    ([path, { isStepPrivate }]) => path.startsWith('posts/') && isStepPrivate !== true,
  ).length;

const inRuns = { userId: 'me', journeyId: 'runs' };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(day(100));
  resetServer();
  removeTransactionHooks();
  deletedFiles.length = 0;
  server.uid = 'me';
  storeUsers('me');
  storeJourney('runs', { userId: 'me' });
  storeJourney('walks', { userId: 'me' });
  storeStep('first', { ...inRuns, createdAt: day(1), mediaFiles: toPhotos('first') });
  storeStep('last', { ...inRuns, createdAt: day(3), mediaFiles: toPhotos('last') });
  storeStep('about the past', { ...inRuns, createdAt: day(9), happenedAt: day(2) });
  storeStep('secret', { ...inRuns, ...privateStep, createdAt: day(8), mediaFiles: toPhotos('s') });
  storeStep('walk', { userId: 'me', journeyId: 'walks', createdAt: day(7) });
  server.documents.set('users/me', { ...getUser(), journeysCount: 2 });
  storeRightTotals();
});

describe.each([false, true])(
  'deleting a step (transactions run twice: %s)',
  (isEveryOneRepeated) => {
    beforeEach(() => {
      transactionHooks.isEveryOneRepeated = isEveryOneRepeated;
    });

    it.each([
      ['last', { lastStepAt: day(2), coverImageUrl: toPhotoUrl('first') }],
      ['first', { lastStepAt: day(3), coverImageUrl: toPhotoUrl('last') }],
      ['about the past', { lastStepAt: day(3), coverImageUrl: toPhotoUrl('last') }],
    ])('%s, leaves the journey with what the others show', async (stepId, journey) => {
      await posts.deleteStep(stepId);

      expect(getPost(stepId)).toBeUndefined();
      expect(getJourney('runs')).toMatchObject({ stepsCount: 2, ...journey });
      expect(getUser()?.stepsCount).toBe(3);
      expectDocumentsToAgree();
    });

    it('that is private, changes nothing that others can read', async () => {
      const [journey, user] = [getJourney('runs'), getUser()];
      await posts.deleteStep('secret');

      expect(getPost('secret')).toBeUndefined();
      expect(getJourney('runs')).toBe(journey);
      expect(getUser()).toBe(user);
      expect(deletedFiles).toEqual(['media/test/s']);
      // So it needs no look at the other steps, only for quotes of this one.
      expect(server.requests.filter((path) => path === 'posts')).toHaveLength(1);
    });

    it('that is the only one, leaves the journey empty', async () => {
      await posts.deleteStep('walk');

      expect(getJourney('walks')).toMatchObject({ stepsCount: 0, lastStepAt: null });
      expectDocumentsToAgree();
    });
  },
);

describe('deleting a step', () => {
  it('takes the likes on it along', async () => {
    storeLikes('last', 'other');
    await posts.deleteStep('last');

    expect([...server.documents.keys()].filter((path) => path.includes('last'))).toEqual([]);
  });

  it.each([undefined, ''])('works for an old one whose journey is %j', async (journeyId) => {
    storeStep('without journey', { userId: 'me', journeyId, createdAt: day(1) });
    storeRightTotals();
    await posts.deleteStep('without journey');

    expect(getPost('without journey')).toBeUndefined();
    expectDocumentsToAgree();
  });

  it('looks again when it was made private meanwhile', async () => {
    transactionHooks.beforeNext = () => posts.setStepPrivate('last', true);
    await posts.deleteStep('last');

    expect(getPost('last')).toBeUndefined();
    expectDocumentsToAgree();
  });

  it('looks again when it was opened meanwhile', async () => {
    transactionHooks.beforeNext = () => posts.setStepPrivate('secret', false);
    await posts.deleteStep('secret');

    expect(getPost('secret')).toBeUndefined();
    expectDocumentsToAgree();
  });

  it('looks again when the step before it was deleted meanwhile', async () => {
    transactionHooks.beforeNext = () => posts.deleteStep('first');
    await posts.deleteStep('last');

    expect(getJourney('runs')).not.toHaveProperty('coverImageUrl');
    expectDocumentsToAgree();
  });

  it('looks again when it moved to another journey meanwhile', async () => {
    const saveIn = (journeyId: string, photoName: string) =>
      posts.createStep(
        stepRequest(journeyId, { stepId: 'moving', mediaFiles: toPhotos(photoName) }),
      );
    await saveIn('runs', 'earlier');
    vi.advanceTimersByTime(60_000);
    transactionHooks.beforeNext = async () => {
      await saveIn('walks', 'newer');
    };
    await posts.deleteStep('moving');

    expect(getPost('moving')).toBeUndefined();
    expect(deletedFiles).toContain('media/test/newer');
    expectDocumentsToAgree();
  });

  it('leaves an old journey the cover of its own', async () => {
    server.documents.set('journeys/walks', { ...getJourney('walks'), coverImageUrl: 'own cover' });
    await posts.deleteStep('walk');

    expect(getJourney('walks')).toMatchObject({ stepsCount: 0, coverImageUrl: 'own cover' });
  });

  it('leaves old counts that are too low at 0', async () => {
    server.documents.set('journeys/walks', { ...getJourney('walks'), stepsCount: undefined });
    server.documents.set('users/me', { ...getUser(), stepsCount: 0 });
    await posts.deleteStep('walk');

    expect(getJourney('walks')?.stepsCount).toBe(0);
    expect(getUser()?.stepsCount).toBe(0);
  });

  it('has nothing to do when it is already gone', async () => {
    await expect(posts.deleteStep('gone')).resolves.toBeUndefined();
    expectDocumentsToAgree();
  });
});

describe('deleting a private step whose words are still in a public one', () => {
  // Whoever made them private lost the connection before those words were removed.
  beforeEach(() => {
    storeJourney('swims', { userId: 'me', isPrivate: true });
    storeStep('swim', { userId: 'me', journeyId: 'swims', isPrivate: true, createdAt: day(5) });
    ['secret', 'swim', 'last'].forEach((stepId) =>
      storeStep(`answer to ${stepId}`, {
        userId: 'other',
        createdAt: day(9),
        ...inspiredBy(stepId, 'me'),
      }),
    );
  });

  // The steps of 'runs' need two transactions, and the private one is in the first.
  it.each([
    ['alone', 'secret', () => posts.deleteStep('secret')],
    ['with a long journey', 'secret', () => profiles.deleteJourney('runs')],
    ['with its private journey', 'swim', () => profiles.deleteJourney('swims')],
  ])('%s, removes them', async (_name, stepId, deleteStep) => {
    await deleteStep();

    expect(getPost(stepId)).toBeUndefined();
    expect(getPost(`answer to ${stepId}`)).not.toHaveProperty('inspiredBy');
    expect(getPost(`answer to ${stepId}`)).toHaveProperty('inspiredFromPostId', stepId);
  });

  it.each([
    ['the step', 'secret', () => posts.deleteStep('secret')],
    ['its journey', 'swim', () => profiles.deleteJourney('swims')],
  ])('removes them before %s, or nobody would look for them again', async (_name, stepId, act) => {
    loseConnectionAfter(1);

    await expect(act()).rejects.toThrow('connection lost');
    expect(getPost(`answer to ${stepId}`)).not.toHaveProperty('inspiredBy');
    expect(getPost(stepId)).toBeDefined();
  });

  it('does not look for quotes of a public step', async () => {
    await posts.deleteStep('last');

    // One look at the other steps of the journey.
    expect(server.requests.filter((path) => path === 'posts')).toHaveLength(1);
    expect(getPost('answer to last')).toHaveProperty('inspiredBy');
  });
});

describe('deleting a journey', () => {
  it('deletes all its steps, whatever is on them, and lowers the counts', async () => {
    storeLikes('last', 'other');
    storeLikes('about the past', 'other');
    await profiles.deleteJourney('runs');

    expect([...server.documents.keys()].sort()).toEqual([
      'journeys/walks',
      'posts/walk',
      'users/me',
    ]);
    expect(getUser()).toMatchObject({ stepsCount: 1, journeysCount: 1 });
    expect(deletedFiles.sort()).toEqual(['media/test/first', 'media/test/last', 'media/test/s']);
    expectDocumentsToAgree();
  });

  it('lowers the counts once when the transaction runs twice', async () => {
    transactionHooks.isEveryOneRepeated = true;
    await profiles.deleteJourney('walks');

    expect(getJourney('walks')).toBeUndefined();
    expect(getUser()).toMatchObject({ stepsCount: 3, journeysCount: 1 });
    expectDocumentsToAgree();
  });

  it('leaves no step behind that was added meanwhile', async () => {
    transactionHooks.beforeNext = async () => {
      await posts.createStep(stepRequest('walks', { stepId: 'added' }));
    };
    await profiles.deleteJourney('walks');

    expect(getPost('added')).toBeUndefined();
    expect(getUser()).toMatchObject({ stepsCount: 3, journeysCount: 1 });
    expectDocumentsToAgree();
  });

  it('lowers the counts right when a step was made private meanwhile', async () => {
    transactionHooks.beforeNext = () => posts.setStepPrivate('last', true);
    await profiles.deleteJourney('runs');

    expect(getUser()).toMatchObject({ stepsCount: 1, journeysCount: 1 });
  });

  it('lowers the counts by its steps, also when an old one counted too few', async () => {
    server.documents.set('journeys/runs', { ...getJourney('runs'), stepsCount: 1 });
    await profiles.deleteJourney('runs');

    expect(getUser()).toMatchObject({ stepsCount: 1, journeysCount: 1 });
  });

  // The first transaction deletes the steps that are too many for the second one.
  it.each([0, 1])('can go on after it stopped with %i transactions done', async (doneCount) => {
    loseConnectionAfter(doneCount);
    await expect(profiles.deleteJourney('runs')).rejects.toThrow('connection lost');
    expect(getJourney('runs')).toBeDefined();
    expect(getUser()?.stepsCount).toBe(countStoredSteps());

    await profiles.deleteJourney('runs');
    expect(getUser()).toMatchObject({ stepsCount: 1, journeysCount: 1 });
    expectDocumentsToAgree();
  });
});

describe('deleting an account', () => {
  const [deleteJourneysAndPosts] = ACCOUNT_DELETION_STEPS;

  it('lowers the count of steps to the end without counting private ones', async () => {
    expect(await deleteJourneysAndPosts(storedContext, 'me')).toBe(true);

    expect([...server.documents.keys()]).toEqual(['users/me']);
    expect(getUser()?.stepsCount).toBe(0);
    expect(await deleteJourneysAndPosts(storedContext, 'me')).toBe(false);
  });

  // Two transactions hide the four public steps, one deletes the journeys, three the steps.
  it.each([3, 4, 5])(
    'keeps that count right when it stops with %i transactions done',
    async (doneCount) => {
      loseConnectionAfter(doneCount);
      await expect(deleteJourneysAndPosts(storedContext, 'me')).rejects.toThrow('connection lost');

      expect(countStoredSteps()).toBeGreaterThan(0);
      expect(getUser()?.stepsCount).toBe(countStoredSteps());
    },
  );

  it('does not touch the profile for private steps only', async () => {
    storeUsers('other');
    server.uid = 'other';
    storeJourney('secrets', { userId: 'other', isPrivate: true });
    await posts.createStep(stepRequest('secrets', { isPrivate: true }));
    const profile = server.documents.get('users/other');
    await deleteJourneysAndPosts(storedContext, 'other');

    expect(server.documents.get('users/other')).toBe(profile);
  });
});
