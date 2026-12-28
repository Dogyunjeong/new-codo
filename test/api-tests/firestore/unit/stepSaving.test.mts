import type { CreateStepRequest } from '@base/shared-types';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { runInSequence } from '../../../../packages/shared-api-controllers/src/firestore/chunks.mts';
import FirestorePostController from '../../../../packages/shared-api-controllers/src/firestore/FirestorePostController.mts';
import { stepRequest } from '../support/journeyWithStep.mts';
import { toPhotos, toPhotoUrl } from '../support/photos.mts';
import { resetServer, server, storedContext } from '../support/storedDocuments.mts';
import {
  day,
  inspiredBy,
  privateStep,
  storeBlock,
  storeJourney,
  storeStep,
  storeUsers,
} from '../support/storedSteps.mts';
import { expectDocumentsToAgree, storeRightTotals } from '../support/storedTotals.mts';
import { removeTransactionHooks, transactionHooks } from '../support/storedTransactions.mts';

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

const posts = new FirestorePostController(storedContext);
const today = day(100);

const getPost = (id: string) => server.documents.get(`posts/${id}`);
const getJourney = (id: string) => server.documents.get(`journeys/${id}`);
const getUser = (id: string) => server.documents.get(`users/${id}`);

/** 'runs' is public and shows a photo of its first step. 'swims' is private, without photos. */
const storeOwnJourneys = (): void => {
  resetServer();
  removeTransactionHooks();
  deletedFiles.length = 0;
  vi.setSystemTime(today);
  server.uid = 'me';
  storeUsers('me', 'other');
  storeJourney('runs', { userId: 'me' });
  storeJourney('swims', { userId: 'me', isPrivate: true });

  const inRuns = { userId: 'me', journeyId: 'runs' };
  storeStep('first', { ...inRuns, createdAt: day(1), mediaFiles: toPhotos('first') });
  storeStep('latest', { ...inRuns, createdAt: day(20) });
  storeStep('secret', {
    ...inRuns,
    ...privateStep,
    createdAt: day(30),
    mediaFiles: toPhotos('secret'),
  });
  storeStep('swim', {
    userId: 'me',
    journeyId: 'swims',
    isPrivate: true,
    createdAt: day(15),
  });
  storeRightTotals();
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  storeOwnJourneys();
});

describe('a new step of today', () => {
  it('is the last one of its journey, and gives it the cover', async () => {
    const step = await posts.createStep(stepRequest('runs', { mediaFiles: toPhotos('new') }));

    expect(getPost(step.id)).toMatchObject({
      isPrivate: false,
      isStepPrivate: false,
      happenedAt: today,
      createdAt: today,
    });
    expect(getJourney('runs')).toMatchObject({
      stepsCount: 3,
      lastStepAt: today,
      coverImageUrl: toPhotoUrl('new'),
    });
    expect(getUser('me')?.stepsCount).toBe(4);
    expectDocumentsToAgree();
  });

  it('keeps the cover when it has no photo', async () => {
    await posts.createStep(stepRequest('runs'));

    expect(getJourney('runs')?.coverImageUrl).toBe(toPhotoUrl('first'));
    expectDocumentsToAgree();
  });
});

describe('any new step', () => {
  // One query for the own private steps, which the result counts, and one for the other
  // steps of the journey when their dates matter. No more when the answer gets lost.
  it.each([
    ['of today', {}, 1],
    ['about an earlier day', { happenedAt: day(10) }, 2],
    ['about an earlier day that is private', { happenedAt: day(10), isPrivate: true }, 1],
  ])('%s asks for others as rarely as possible', async (_name, request, queriesCount) => {
    transactionHooks.isEveryOneRepeated = true;
    await posts.createStep(stepRequest('runs', request));

    expect(server.requests.filter((path) => path === 'posts')).toHaveLength(queriesCount);
    expectDocumentsToAgree();
  });

  it('is refused without words and photos', async () => {
    await expect(posts.createStep(stepRequest('runs', { content: ' ' }))).rejects.toThrow(
      'Step is empty',
    );
  });

  it.each([
    ['its journey', 'journeys/runs', 'Journey not found'],
    ['the profile of its author', 'users/me', 'Profile not found'],
  ])('is refused without %s', async (_name, path, message) => {
    server.documents.delete(path);

    await expect(posts.createStep(stepRequest('runs', { stepId: 'new' }))).rejects.toThrow(message);
    expect(getPost('new')).toBeUndefined();
  });
});

describe('a step that its author keeps private', () => {
  it.each(['runs', 'swims'])('changes nothing that others can read in %s', async (journeyId) => {
    const [journey, user] = [getJourney(journeyId), getUser('me')];
    const step = await posts.createStep(
      stepRequest(journeyId, { isPrivate: true, mediaFiles: toPhotos('new') }),
    );

    expect(getPost(step.id)).toMatchObject({ isPrivate: true, isStepPrivate: true });
    expect(getJourney(journeyId)).toBe(journey);
    expect(getUser('me')).toBe(user);
    expectDocumentsToAgree();
  });

  it('is counted in the answer to its author', async () => {
    const step = await posts.createStep(stepRequest('runs', { isPrivate: true }));

    expect(step).toMatchObject({
      isPrivate: true,
      journey: { isPrivate: false, stepsCount: 4, lastStepAt: today },
    });
  });

  it('may quote an own private step, which a public one may not', async () => {
    const quote = { inspiredFromStepId: 'secret' };

    await expect(posts.createStep(stepRequest('runs', quote))).rejects.toMatchObject({
      code: 'private',
    });
    await posts.createStep(stepRequest('swims', quote));
    const step = await posts.createStep(stepRequest('runs', { ...quote, isPrivate: true }));
    expect(step.inspiredBy).toMatchObject({ stepId: 'secret' });
  });
});

describe('a step about an earlier day', () => {
  it('stands at midday of that day and does not move the last step back', async () => {
    const step = await posts.createStep(
      stepRequest('runs', {
        happenedAt: new Date(2026, 0, 10, 23, 30),
        mediaFiles: toPhotos('new'),
      }),
    );

    expect(step).toMatchObject({ happenedAt: new Date(2026, 0, 10, 12), createdAt: today });
    // For its author, the last step is still the private one.
    expect(step.journey).toMatchObject({ stepsCount: 4, lastStepAt: day(30) });
    // Later than the step that gave the cover so far.
    expect(getJourney('runs')).toMatchObject({
      lastStepAt: day(20),
      coverImageUrl: toPhotoUrl('new'),
    });
    expectDocumentsToAgree();
  });

  it('takes the cover only from an earlier step', async () => {
    await posts.createStep(
      stepRequest('runs', { happenedAt: day(-3), mediaFiles: toPhotos('new') }),
    );

    expect(getJourney('runs')?.coverImageUrl).toBe(toPhotoUrl('first'));
    expectDocumentsToAgree();
  });

  it('is not the last one of an old journey that does not say when that was', async () => {
    server.documents.set('journeys/runs', { ...getJourney('runs'), lastStepAt: undefined });
    await posts.createStep(stepRequest('runs', { happenedAt: day(10) }));

    expect(getJourney('runs')?.lastStepAt).toEqual(day(20));
    expectDocumentsToAgree();
  });

  it('is the last one in a journey without steps', async () => {
    storeJourney('walks', { userId: 'me' });
    const step = await posts.createStep(stepRequest('walks', { happenedAt: day(3) }));

    expect(getJourney('walks')?.lastStepAt).toEqual(step.happenedAt);
    expectDocumentsToAgree();
  });

  it('is refused when that day is still to come', async () => {
    await expect(posts.createStep(stepRequest('runs', { happenedAt: day(102) }))).rejects.toThrow(
      'in the future',
    );
    expectDocumentsToAgree();
  });
});

const everyKindOfTry: Partial<CreateStepRequest>[] = ['runs', 'swims'].flatMap((journeyId) =>
  [false, true].flatMap((isPrivate) =>
    [undefined, day(10)].flatMap((happenedAt) =>
      [[], toPhotos('new')].map((mediaFiles) => ({ journeyId, isPrivate, happenedAt, mediaFiles })),
    ),
  ),
);

const everyPairOfTries = everyKindOfTry.flatMap((firstTry) =>
  everyKindOfTry.map((secondTry) => [firstTry, secondTry]),
);

describe('trying again with the same step', () => {
  const saveStep = (request: Partial<CreateStepRequest>) =>
    posts.createStep(stepRequest('runs', { stepId: 'new', ...request }));

  const saveAndCheckStep = async (
    request: Partial<CreateStepRequest>,
    situation: string,
  ): Promise<void> => {
    const step = await saveStep(request);
    const { journeyId, isStepPrivate, mediaFiles } = getPost('new') ?? {};

    expect({ journeyId, isPrivate: isStepPrivate, mediaFiles }, situation).toEqual({
      journeyId: request.journeyId,
      isPrivate: request.isPrivate,
      mediaFiles: request.mediaFiles,
    });
    expect(step, `the answer ${situation}`).toEqual(await posts.getStep('new'));
    expectDocumentsToAgree(situation);
  };

  it.each([false, true])(
    'keeps everything right, whatever changed since the first try (transactions run twice: %s)',
    async (isEveryOneRepeated) => {
      await runInSequence(everyPairOfTries, async ([firstTry, secondTry]) => {
        const situation = JSON.stringify([firstTry, secondTry]);
        storeOwnJourneys();
        transactionHooks.isEveryOneRepeated = isEveryOneRepeated;

        await saveAndCheckStep(firstTry, situation);
        vi.advanceTimersByTime(60_000);
        await saveAndCheckStep(secondTry, situation);
      });
    },
  );

  it('keeps everything right when the first try arrives in the middle of the second', async () => {
    await runInSequence(everyPairOfTries, async ([firstTry, secondTry]) => {
      storeOwnJourneys();
      transactionHooks.beforeNext = async () => {
        vi.setSystemTime(today.getTime() - 60_000);
        await saveStep(firstTry);
        vi.setSystemTime(today);
      };

      await saveAndCheckStep(secondTry, JSON.stringify([firstTry, secondTry]));
    });
  });

  it('deletes the photos that only the first try had', async () => {
    const [kept, dropped] = toPhotos('kept', 'dropped');
    await saveStep({ mediaFiles: [kept, dropped] });
    vi.advanceTimersByTime(60_000);
    await saveStep({ mediaFiles: [kept] });

    await vi.waitFor(() => expect(deletedFiles).toEqual([dropped.uploadedGCSKey]));
  });

  it('keeps the likes and comments that the step already got', async () => {
    await saveStep({});
    server.documents.set('posts/new', { ...getPost('new'), likesCount: 2, commentsCount: 1 });
    vi.advanceTimersByTime(60_000);

    expect(await saveStep({ content: 'Better words' })).toMatchObject({
      content: 'Better words',
      likesCount: 2,
      commentsCount: 1,
    });
  });

  it('takes the words out of public steps when the step is private now', async () => {
    await saveStep({});
    storeStep('of someone else', {
      userId: 'other',
      createdAt: day(99),
      ...inspiredBy('new', 'me'),
    });
    await saveStep({ isPrivate: true });

    expect(getPost('of someone else')).not.toHaveProperty('inspiredBy');
    expectDocumentsToAgree();
  });
});

describe('while a step is being saved', () => {
  it('another device can add a later step', async () => {
    transactionHooks.beforeNext = async () => {
      await posts.createStep(stepRequest('runs', { mediaFiles: toPhotos('of today') }));
    };
    await posts.createStep(
      stepRequest('runs', { happenedAt: day(50), mediaFiles: toPhotos('new') }),
    );

    expect(getJourney('runs')).toMatchObject({
      stepsCount: 4,
      lastStepAt: today,
      coverImageUrl: toPhotoUrl('of today'),
    });
    expectDocumentsToAgree();
  });

  it('another device whose clock is ahead can add one', async () => {
    const soon = new Date(today.getTime() + 60_000);
    transactionHooks.beforeNext = async () => {
      vi.setSystemTime(soon);
      await posts.createStep(stepRequest('runs', { mediaFiles: toPhotos('ahead') }));
      vi.setSystemTime(today);
    };
    await posts.createStep(stepRequest('runs', { mediaFiles: toPhotos('new') }));

    expect(getJourney('runs')).toMatchObject({
      stepsCount: 4,
      lastStepAt: soon,
      coverImageUrl: toPhotoUrl('ahead'),
    });
    expectDocumentsToAgree();
  });
});

describe('an old journey with a cover of its own', () => {
  it('keeps it until a step has a photo', async () => {
    storeJourney('walks', { userId: 'me', coverImageUrl: 'own cover' });
    const saveWalk = async (request: Partial<CreateStepRequest>) => {
      await posts.createStep(stepRequest('walks', { stepId: 'new', ...request }));
      vi.advanceTimersByTime(60_000);
      return getJourney('walks')?.coverImageUrl;
    };

    expect(await saveWalk({})).toBe('own cover');
    expect(await saveWalk({ content: 'Better words' })).toBe('own cover');
    expect(await saveWalk({ mediaFiles: toPhotos('new') })).toBe(toPhotoUrl('new'));
  });
});

describe('a step that was inspired by another one', () => {
  beforeEach(() => storeStep('of-other', { userId: 'other', createdAt: day(5) }));

  it.each([
    ['is gone', () => server.documents.delete('posts/of-other')],
    [
      'is private now',
      () => storeStep('of-other', { userId: 'other', ...privateStep, createdAt: day(5) }),
    ],
    ['is by someone who blocked the user', () => storeBlock('other', 'me')],
    ['is by someone who deleted their account', () => server.documents.delete('users/other')],
  ])('is refused when the other one %s', async (_name, change) => {
    change();

    await expect(
      posts.createStep(stepRequest('runs', { inspiredFromStepId: 'of-other' })),
    ).rejects.toMatchObject({ name: 'StepInspirationError', code: 'missing' });
  });

  it('shows the current name of the author, but does not store it', async () => {
    const step = await posts.createStep(stepRequest('runs', { inspiredFromStepId: 'of-other' }));

    expect(step.inspiredBy).toMatchObject({
      authorUsername: 'other',
      authorDisplayName: 'Name of other',
    });
    expect(step).toEqual(await posts.getStep(step.id));
    expect(getPost(step.id)?.inspiredBy).toEqual({
      stepId: 'of-other',
      authorId: 'other',
      authorUsername: 'other',
      excerpt: 'Words of of-other',
    });
  });
});
