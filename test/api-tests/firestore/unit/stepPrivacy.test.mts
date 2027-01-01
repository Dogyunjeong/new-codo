import { QuotesNotRemovedError } from '@base/shared-api-controllers/firestore';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import FirestorePostController from '../../../../packages/shared-api-controllers/src/firestore/FirestorePostController.mts';
import { stepRequest } from '../support/journeyWithStep.mts';
import { toPhotos, toPhotoUrl } from '../support/photos.mts';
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

// Deleting a step deletes its photos too, and there are none.
vi.mock('firebase/storage', () => ({ ref: () => ({}), deleteObject: async () => undefined }));

const posts = new FirestorePostController(storedContext);

const getPost = (id: string) => server.documents.get(`posts/${id}`);
const getJourney = (id: string) => server.documents.get(`journeys/${id}`);

const inRuns = { userId: 'me', journeyId: 'runs' };
const inSwims = { userId: 'me', journeyId: 'swims', isPrivate: true };

/** 'runs' is public and 'swims' is private. The last step of each has the cover. */
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(day(100));
  resetServer();
  removeTransactionHooks();
  server.uid = 'me';
  storeUsers('me', 'other');
  storeJourney('runs', { userId: 'me' });
  storeJourney('swims', { userId: 'me', isPrivate: true });
  storeStep('first', { ...inRuns, createdAt: day(1), mediaFiles: toPhotos('first') });
  storeStep('middle', { ...inRuns, createdAt: day(2), mediaFiles: toPhotos('middle') });
  storeStep('last', { ...inRuns, createdAt: day(3), mediaFiles: toPhotos('last') });
  storeStep('secret', { ...inRuns, ...privateStep, createdAt: day(4), mediaFiles: toPhotos('s') });
  storeStep('swim', { ...inSwims, createdAt: day(5), mediaFiles: toPhotos('swim') });
  storeStep('of-other', { userId: 'other', createdAt: day(1) });
  storeRightTotals();
});

describe('making a step private', () => {
  it('takes it out of everything that others can read', async () => {
    await posts.setStepPrivate('last', true);

    expect(getPost('last')).toMatchObject({
      isPrivate: true,
      isStepPrivate: true,
      updatedAt: day(100),
    });
    expect(getJourney('runs')).toMatchObject({
      stepsCount: 2,
      lastStepAt: day(2),
      coverImageUrl: toPhotoUrl('middle'),
    });
    expectDocumentsToAgree();
  });

  it('leaves the date and the cover alone when they are not from this step', async () => {
    await posts.setStepPrivate('first', true);

    expect(getJourney('runs')).toMatchObject({
      stepsCount: 2,
      lastStepAt: day(3),
      coverImageUrl: toPhotoUrl('last'),
    });
    expectDocumentsToAgree();
  });

  it('also counts in a private journey, so that opening the journey needs no recount', async () => {
    await posts.setStepPrivate('swim', true);

    expect(getJourney('swims')).toMatchObject({ stepsCount: 0, lastStepAt: null });
    expect(getJourney('swims')).not.toHaveProperty('coverImageUrl');
    expectDocumentsToAgree();
  });

  it('removes its words from public steps, and leaves all other quotes', async () => {
    const quoteOfLast = inspiredBy('last', 'me');
    storeStep('public', { userId: 'other', createdAt: day(6), ...quoteOfLast });
    storeStep('private', { userId: 'other', createdAt: day(6), ...privateStep, ...quoteOfLast });
    storeStep('about first', { userId: 'other', createdAt: day(6), ...inspiredBy('first', 'me') });
    storeStep('mine', { ...inRuns, createdAt: day(7), ...quoteOfLast });
    storeRightTotals();
    await posts.setStepPrivate('last', true);

    expect(getPost('public')).not.toHaveProperty('inspiredBy');
    expect(getPost('public')).toHaveProperty('inspiredFromPostId', 'last');
    expect(getPost('mine')).not.toHaveProperty('inspiredBy');
    expect(getPost('private')).toHaveProperty('inspiredBy');
    expect(getPost('about first')).toHaveProperty('inspiredBy');
    expectDocumentsToAgree();
  });

  describe('while others change the steps that quote it', () => {
    const quoteOfLast = inspiredBy('last', 'me');
    const answerIds = ['a', 'b', 'c', 'd', 'e', 'f'];

    const hideAnswer = (id: string): void =>
      storeStep(id, { userId: 'other', createdAt: day(6), ...privateStep, ...quoteOfLast });

    /**
     * Lets others make one of the changes before each transaction that removes quotes. The
     * transaction before those hides the step itself.
     */
    const changeBeforeEachRemoval = (...changes: (() => void)[]): void => {
      const changeBeforeNext = ([change, ...laterChanges]: (() => void)[]): void => {
        transactionHooks.beforeNext = async () => {
          change?.();
          changeBeforeNext(laterChanges);
        };
      };
      const beforeHidingStep = (): void => undefined;

      changeBeforeNext([beforeHidingStep, ...changes]);
    };

    beforeEach(() => {
      answerIds.forEach((id) =>
        storeStep(id, { userId: 'other', createdAt: day(6), ...quoteOfLast }),
      );
    });

    it.each([
      ['becomes private', () => hideAnswer('a')],
      ['is deleted', () => void server.documents.delete('posts/a')],
      [
        'quotes another step instead',
        () => storeStep('a', { userId: 'other', createdAt: day(6), ...inspiredBy('x', 'x') }),
      ],
    ])('removes its words from all the others when one %s', async (_name, change) => {
      changeBeforeEachRemoval(change);
      await posts.setStepPrivate('last', true);

      const [, ...otherAnswerIds] = answerIds;
      otherAnswerIds.forEach((id) => expect(getPost(id)).not.toHaveProperty('inspiredBy'));
      expectDocumentsToAgree();
    });

    it('gives up when that never ends, but keeps the step private', async () => {
      changeBeforeEachRemoval(...answerIds.map((id) => () => hideAnswer(id)));

      await expect(posts.setStepPrivate('last', true)).rejects.toMatchObject({
        name: 'QuotesNotRemovedError',
        code: 'permission-denied',
        cause: { code: 'permission-denied' },
      });
      expect(getPost('last')).toMatchObject({ isPrivate: true, isStepPrivate: true });
      // Five tries met five changes, so one answer never got its turn.
      expect(getPost('f')).toMatchObject({ isPrivate: false });
    });

    it('says without a connection that only the words are left, and removes them later', async () => {
      loseConnectionAfter(1);

      const failedTry = posts.setStepPrivate('last', true);
      await expect(failedTry).rejects.toBeInstanceOf(QuotesNotRemovedError);
      await expect(failedTry).rejects.toMatchObject({ cause: { message: 'connection lost' } });
      expect(getPost('last')?.isPrivate).toBe(true);
      expect(getPost('a')).toHaveProperty('inspiredBy');

      removeTransactionHooks();
      await posts.setStepPrivate('last', true);
      answerIds.forEach((id) => expect(getPost(id)).not.toHaveProperty('inspiredBy'));
    });

    it('fails with the plain error when the step itself could not be made private', async () => {
      loseConnectionAfter(0);

      const failedTry = posts.setStepPrivate('last', true);
      await expect(failedTry).rejects.toThrow('connection lost');
      await expect(failedTry).rejects.not.toBeInstanceOf(QuotesNotRemovedError);
      expect(getPost('last')?.isPrivate).toBe(false);
    });
  });

  it('can be repeated, to remove the words that a try before could not', async () => {
    await posts.setStepPrivate('last', true);
    const [post, journey, author] = [
      getPost('last'),
      getJourney('runs'),
      server.documents.get('users/me'),
    ];
    storeStep('public', { userId: 'other', createdAt: day(6), ...inspiredBy('last', 'me') });
    await posts.setStepPrivate('last', true);

    expect(getPost('public')).not.toHaveProperty('inspiredBy');
    expect(getPost('last')).toEqual(post);
    expect(getJourney('runs')).toBe(journey);
    expect(server.documents.get('users/me')).toBe(author);
  });

  it('changes a step that is private already, so that a late try to open it is refused', async () => {
    const post = getPost('secret');
    vi.setSystemTime(day(101));
    await posts.setStepPrivate('secret', true);

    expect(getPost('secret')).toEqual({ ...post, updatedAt: day(101) });
    expectDocumentsToAgree();
  });

  it('leaves an old quote that does not name its author, which the rules protect', async () => {
    const oldQuote = { stepId: 'last', authorUsername: 'me', excerpt: 'Words of last' };
    storeStep('old answer', { userId: 'other', createdAt: day(6), inspiredBy: oldQuote });
    await posts.setStepPrivate('last', true);

    expect(getPost('last')?.isPrivate).toBe(true);
    expect(getPost('old answer')).toHaveProperty('inspiredBy');
  });

  it('never leaves the photo of a private step behind when two are changed at once', async () => {
    await Promise.all(['last', 'middle'].map((stepId) => posts.setStepPrivate(stepId, true)));

    expect(getJourney('runs')).toMatchObject({
      stepsCount: 1,
      coverImageUrl: toPhotoUrl('first'),
    });
    expectDocumentsToAgree();
  });
});

describe('opening a step again', () => {
  it('counts it and shows its photo', async () => {
    await posts.setStepPrivate('secret', false);

    expect(getPost('secret')).toMatchObject({ isPrivate: false, isStepPrivate: false });
    expect(getJourney('runs')).toMatchObject({
      stepsCount: 4,
      lastStepAt: day(4),
      coverImageUrl: toPhotoUrl('s'),
    });
    expectDocumentsToAgree();
  });

  it('does not open a step of a private journey to others', async () => {
    storeStep('swim', { ...inSwims, isStepPrivate: true, createdAt: day(5) });
    storeRightTotals();
    await posts.setStepPrivate('swim', false);

    expect(getPost('swim')).toMatchObject({ isPrivate: true, isStepPrivate: false });
    expect(getJourney('swims')?.stepsCount).toBe(1);
    expectDocumentsToAgree();
  });

  it('does not open one in an old journey that does not say who can read it', async () => {
    storeJourney('runs', { userId: 'me', isPrivate: undefined });
    await posts.setStepPrivate('secret', false);

    expect(getPost('secret')).toMatchObject({ isPrivate: true, isStepPrivate: false });
  });

  it.each([
    ['an own private step', inspiredBy('swim', 'me')],
    ['a private step of someone else', inspiredBy('hidden', 'other')],
    ['a deleted step', inspiredBy('gone', 'other')],
    ['something that cannot be a step', inspiredBy('a/b', 'other')],
  ])('drops a quote of %s', async (_name, quote) => {
    storeStep('hidden', { userId: 'other', ...privateStep, createdAt: day(1) });
    storeStep('secret', { ...inRuns, ...privateStep, ...quote, createdAt: day(4) });
    await posts.setStepPrivate('secret', false);

    expect(getPost('secret')).not.toHaveProperty('inspiredBy');
    expect(getPost('secret')).toHaveProperty('inspiredFromPostId');
    expectDocumentsToAgree();
  });

  it('keeps a quote of a public step', async () => {
    const quote = inspiredBy('of-other', 'other');
    storeStep('secret', { ...inRuns, ...privateStep, ...quote, createdAt: day(4) });
    await posts.setStepPrivate('secret', false);

    expect(getPost('secret')).toHaveProperty('inspiredBy.stepId', 'of-other');
  });

  it('is refused when the quoted step becomes private just then, and works on the next try', async () => {
    const quote = inspiredBy('of-other', 'other');
    storeStep('secret', { ...inRuns, ...privateStep, ...quote, createdAt: day(4) });
    transactionHooks.beforeNext = async () => {
      storeStep('of-other', { userId: 'other', ...privateStep, createdAt: day(1) });
    };
    const openStep = () => posts.setStepPrivate('secret', false);

    await expect(openStep()).rejects.toMatchObject({ code: 'permission-denied' });
    expect(getPost('secret')).toMatchObject({ isPrivate: true, isStepPrivate: true });

    await openStep();
    expect(getPost('secret')).toMatchObject({ isPrivate: false, isStepPrivate: false });
    expect(getPost('secret')).not.toHaveProperty('inspiredBy');
    expectDocumentsToAgree();
  });

  it('keeps a quote of a private step while the journey is private', async () => {
    const quote = inspiredBy('secret', 'me');
    storeStep('swim', { ...inSwims, ...quote, isStepPrivate: true, createdAt: day(5) });
    storeRightTotals();
    await posts.setStepPrivate('swim', false);

    expect(getPost('swim')).toHaveProperty('inspiredBy');
  });
});

describe('changing who can see a step', () => {
  it.each([true, false])(
    'keeps the counts right when it is saved twice (%s)',
    async (isPrivate) => {
      transactionHooks.isEveryOneRepeated = true;
      await posts.setStepPrivate('last', isPrivate);
      await posts.setStepPrivate('secret', isPrivate);

      expectDocumentsToAgree();
    },
  );

  it('treats an old step without the new fields as an open one', async () => {
    const oldStep = {
      ...inRuns,
      createdAt: day(9),
      isStepPrivate: undefined,
      happenedAt: undefined,
    };
    storeStep('old', oldStep);
    storeRightTotals();
    const post = getPost('old');

    await posts.setStepPrivate('old', false);
    expect(getPost('old')).toBe(post);

    await posts.setStepPrivate('old', true);
    expect(getJourney('runs')?.lastStepAt).toEqual(day(3));
    expectDocumentsToAgree();

    await posts.setStepPrivate('old', false);
    expect(getJourney('runs')?.lastStepAt).toEqual(day(9));
    expectDocumentsToAgree();
  });

  it.each([undefined, ''])('can only hide an old step whose journey is %j', async (journeyId) => {
    storeStep('without journey', { userId: 'me', journeyId, createdAt: day(1) });
    storeRightTotals();
    await posts.setStepPrivate('without journey', true);

    expect(getPost('without journey')).toMatchObject({ isPrivate: true, isStepPrivate: true });
    expectDocumentsToAgree();
    await expect(posts.setStepPrivate('without journey', false)).rejects.toThrow(
      'Journey not found',
    );
  });

  it('looks again when the journey changed meanwhile', async () => {
    transactionHooks.beforeNext = async () => {
      await posts.deleteStep('middle');
    };
    await posts.setStepPrivate('last', true);

    expect(getJourney('runs')?.coverImageUrl).toBe(toPhotoUrl('first'));
    expectDocumentsToAgree();
  });

  it('looks again when the step moved to another journey meanwhile', async () => {
    const saveIn = (journeyId: string) =>
      posts.createStep(stepRequest(journeyId, { stepId: 'moving', isPrivate: true }));
    await saveIn('runs');
    vi.advanceTimersByTime(60_000);
    transactionHooks.beforeNext = async () => {
      await saveIn('swims');
    };
    await posts.setStepPrivate('moving', false);

    expect(getPost('moving')).toMatchObject({ journeyId: 'swims', isPrivate: true });
    expect(getJourney('swims')?.stepsCount).toBe(2);
    expectDocumentsToAgree();
  });

  it('works only for own steps that still exist', async () => {
    await expect(posts.setStepPrivate('gone', true)).rejects.toThrow('Step not found');
    await expect(posts.setStepPrivate('of-other', true)).rejects.toThrow('own steps');
    expect(getPost('of-other')?.isPrivate).toBe(false);

    server.uid = 'other';
    await expect(posts.setStepPrivate('secret', false)).rejects.toMatchObject({
      code: 'permission-denied',
    });
  });
});

describe('undoing one try to open a step', () => {
  const quoteOfSecret = inspiredBy('secret', 'me');

  it('makes the step private again when that try opened it', async () => {
    await posts.setStepPrivate('secret', false, 'try-1');
    expect(getPost('secret')).toMatchObject({ isPrivate: false, sharingId: 'try-1' });
    storeStep('answer', { userId: 'other', createdAt: day(6), ...quoteOfSecret });
    storeRightTotals();

    await posts.undoStepSharing('secret', 'try-1');
    expect(getPost('secret')).toMatchObject({ isPrivate: true, isStepPrivate: true });
    expect(getPost('secret')).not.toHaveProperty('sharingId');
    expect(getPost('answer')).not.toHaveProperty('inspiredBy');
    expectDocumentsToAgree();
  });

  it('can be repeated when only the words were left', async () => {
    await posts.setStepPrivate('secret', false, 'try-1');
    storeStep('answer', { userId: 'other', createdAt: day(6), ...quoteOfSecret });
    storeRightTotals();
    loseConnectionAfter(1);
    await expect(posts.undoStepSharing('secret', 'try-1')).rejects.toMatchObject({
      name: 'QuotesNotRemovedError',
    });

    removeTransactionHooks();
    await posts.undoStepSharing('secret', 'try-1');
    expect(getPost('answer')).not.toHaveProperty('inspiredBy');
  });

  it('leaves a step that was made private and then opened by another try', async () => {
    await posts.setStepPrivate('secret', false, 'try-1');
    await posts.setStepPrivate('secret', true);
    await posts.setStepPrivate('secret', false, 'try-2');
    storeStep('answer', { userId: 'other', createdAt: day(6), ...quoteOfSecret });
    storeRightTotals();
    const post = getPost('secret');

    await posts.undoStepSharing('secret', 'try-1');
    expect(getPost('secret')).toEqual({ ...post, updatedAt: expect.any(Date) });
    expect(getPost('answer')).toHaveProperty('inspiredBy');
  });

  it('leaves a step that was shared once more while it was open', async () => {
    await posts.setStepPrivate('secret', false, 'try-1');
    vi.advanceTimersByTime(60_000);
    await posts.setStepPrivate('secret', false, 'try-2');
    expect(getPost('secret')?.sharingId).toBe('try-2');

    await posts.undoStepSharing('secret', 'try-1');
    expect(getPost('secret')?.isPrivate).toBe(false);
    expectDocumentsToAgree();
  });

  it('leaves a step that was public from the start, or was saved as public since', async () => {
    await posts.undoStepSharing('last', 'try-1');
    expect(getPost('last')?.isPrivate).toBe(false);

    await posts.setStepPrivate('secret', false, 'try-1');
    vi.advanceTimersByTime(60_000);
    await posts.createStep(stepRequest('runs', { stepId: 'secret', isPrivate: false }));
    await posts.undoStepSharing('secret', 'try-1');
    expect(getPost('secret')?.isPrivate).toBe(false);
  });

  it('changes a step that is still private, so that the late try is refused', async () => {
    const post = getPost('secret');
    vi.setSystemTime(day(101));
    await posts.undoStepSharing('secret', 'try-1');

    expect(getPost('secret')).toEqual({ ...post, updatedAt: day(101) });
  });

  it('makes a step in a private journey private by itself', async () => {
    await posts.setStepPrivate('swim', true);
    await posts.setStepPrivate('swim', false, 'try-1');
    await posts.undoStepSharing('swim', 'try-1');

    expect(getPost('swim')).toMatchObject({ isPrivate: true, isStepPrivate: true });
    expectDocumentsToAgree();
  });

  it.each([
    ['its own try arrives', 'try-1', true],
    ['another try arrives', 'try-2', false],
  ])('looks again when %s meanwhile', async (_name, sharingId, isPrivate) => {
    transactionHooks.beforeNext = async () => {
      vi.advanceTimersByTime(60_000);
      await posts.setStepPrivate('secret', false, sharingId);
    };
    await posts.undoStepSharing('secret', 'try-1');

    expect(getPost('secret')?.isPrivate).toBe(isPrivate);
    expectDocumentsToAgree();
  });

  it('fails to open a step that another try opened meanwhile, so that each can be undone', async () => {
    transactionHooks.beforeNext = async () => {
      vi.advanceTimersByTime(60_000);
      await posts.setStepPrivate('secret', false, 'try-2');
    };
    await expect(posts.setStepPrivate('secret', false, 'try-1')).rejects.toThrow('meanwhile');

    await posts.undoStepSharing('secret', 'try-1');
    expect(getPost('secret')).toMatchObject({ isPrivate: false, sharingId: 'try-2' });
    await posts.undoStepSharing('secret', 'try-2');
    expect(getPost('secret')?.isPrivate).toBe(true);
  });

  it('can share an open step while the undo of an earlier try changes it', async () => {
    await posts.setStepPrivate('secret', false, 'try-2');
    transactionHooks.beforeNext = async () => {
      vi.advanceTimersByTime(60_000);
      await posts.undoStepSharing('secret', 'try-1');
    };
    await posts.setStepPrivate('secret', false, 'try-3');

    expect(getPost('secret')).toMatchObject({ isPrivate: false, sharingId: 'try-3' });
  });

  it('changes a step that it leaves open, so that its own late try cannot take it over', async () => {
    await posts.setStepPrivate('secret', false, 'try-1');
    vi.setSystemTime(day(101));
    await posts.undoStepSharing('secret', 'try-2');

    expect(getPost('secret')).toMatchObject({ sharingId: 'try-1', updatedAt: day(101) });
    await posts.undoStepSharing('secret', 'try-1');
    expect(getPost('secret')?.isPrivate).toBe(true);
  });

  it('keeps the id when the transaction runs twice', async () => {
    transactionHooks.isEveryOneRepeated = true;
    await posts.setStepPrivate('secret', false, 'try-1');

    expect(getPost('secret')?.sharingId).toBe('try-1');
    expectDocumentsToAgree();
  });
});
