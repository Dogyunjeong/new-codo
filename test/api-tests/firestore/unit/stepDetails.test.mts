import { beforeEach, describe, expect, it, vi } from 'vitest';
import FirestorePostController from '../../../../packages/shared-api-controllers/src/firestore/FirestorePostController.mts';
import { resetServer, server, storedContext } from '../support/storedDocuments.mts';
import {
  day,
  inspiredBy,
  privateStep,
  storeJourney,
  storeStep,
  storeUsers,
} from '../support/storedSteps.mts';
import { storeRightTotals } from '../support/storedTotals.mts';

vi.mock('firebase/firestore', async (importOriginal) => {
  const { readFromStoredDocuments } = await import('../support/storedDocuments.mts');
  return readFromStoredDocuments(await importOriginal());
});

const posts = new FirestorePostController(storedContext);
const inRuns = { userId: 'author', journeyId: 'runs' };

beforeEach(() => {
  resetServer();
  server.uid = 'reader';
  storeUsers('author', 'reader', 'other');
  storeJourney('runs', { userId: 'author' });
  storeStep('run', { ...inRuns, createdAt: day(5), happenedAt: day(1) });
  storeStep('secret', { ...inRuns, ...privateStep, createdAt: day(3) });
  storeRightTotals();
});

describe('a step', () => {
  it('says when it happened, and who can see it and its journey', async () => {
    expect(await posts.getStep('run')).toMatchObject({
      isPrivate: false,
      happenedAt: day(1),
      createdAt: day(5),
      journey: { isPrivate: false },
    });

    server.uid = 'author';
    storeJourney('swims', { userId: 'author', isPrivate: true });
    storeStep('swim', { userId: 'author', journeyId: 'swims', isPrivate: true, createdAt: day(4) });
    // Its own choice, not the privacy it has from its journey.
    expect(await posts.getStep('swim')).toMatchObject({
      isPrivate: false,
      journey: { isPrivate: true },
    });
    expect(await posts.getStep('secret')).toMatchObject({
      isPrivate: true,
      journey: { isPrivate: false },
    });
  });

  it('happened when it was shared, as long as an old one does not say so', async () => {
    storeStep('old', {
      ...inRuns,
      createdAt: day(2),
      happenedAt: undefined,
      isStepPrivate: undefined,
    });

    expect(await posts.getStep('old')).toMatchObject({ happenedAt: day(2), isPrivate: false });
  });

  it('counts the private steps of its journey for the author only', async () => {
    expect((await posts.getStep('run'))?.journey).toMatchObject({ stepsCount: 1 });

    server.uid = 'author';
    expect((await posts.getStep('run'))?.journey).toMatchObject({ stepsCount: 2 });
  });

  it('names the partner app it was shared from, and no app it does not know', async () => {
    const shared = { ...inRuns, createdAt: day(6), learningLanguage: 'ko' };
    storeStep('from partner', { ...shared, source: 'woojoolearn' });
    storeStep('from new partner', { ...shared, source: 'another-app' });
    storeStep('from nowhere', { ...shared, source: null as unknown as string });

    expect((await posts.getStep('from partner'))?.source).toBe('woojoolearn');
    expect((await posts.getStep('from new partner'))?.source).toBeUndefined();
    expect((await posts.getStep('from nowhere'))?.source).toBeUndefined();
    expect((await posts.getStep('run'))?.source).toBeUndefined();
    expect((await posts.getStepWithNeighbors('from partner'))?.source).toBe('woojoolearn');
  });

  it('needs no look at private steps when all steps are by others', async () => {
    await posts.getStep('run');

    expect(server.requests).not.toContain('posts');
  });
});

describe('the quote in a step', () => {
  const storeAnswer = (id: string, quote: object): void =>
    storeStep(id, { userId: 'other', createdAt: day(9), ...quote });

  const loadQuote = async (id: string) =>
    (await posts.getStepsByUser('other')).find((step) => step.id === id)?.inspiredBy;

  it('shows the current name of its author', async () => {
    storeAnswer('answer', inspiredBy('run', 'author'));

    expect(await loadQuote('answer')).toEqual({
      stepId: 'run',
      authorId: 'author',
      authorUsername: 'author',
      authorDisplayName: 'Name of author',
      excerpt: 'Words of run',
    });
  });

  it('falls back to the username of an author without a name', async () => {
    server.documents.set('users/author', { username: 'author' });
    storeAnswer('answer', inspiredBy('run', 'author'));

    expect((await loadQuote('answer'))?.authorDisplayName).toBe('author');
  });

  it('is hidden while the quoted step is private, except from its author', async () => {
    storeAnswer('answer', inspiredBy('secret', 'author'));
    expect(await loadQuote('answer')).toBeNull();

    server.uid = 'author';
    expect(await loadQuote('answer')).toMatchObject({ stepId: 'secret' });
  });

  it('is hidden from everyone once the quoted step was deleted, which may have been private', async () => {
    storeAnswer('answer', inspiredBy('gone', 'author'));
    expect(await loadQuote('answer')).toBeNull();

    server.uid = 'author';
    expect(await loadQuote('answer')).toBeNull();
  });

  it('is hidden from an old quote of a private step that does not name its author', async () => {
    storeAnswer('answer', {
      inspiredBy: { stepId: 'secret', authorUsername: 'author', excerpt: 'Words of secret' },
    });
    storeAnswer('open answer', {
      inspiredBy: { stepId: 'run', authorUsername: 'author', excerpt: 'Words of run' },
    });

    expect(await loadQuote('answer')).toBeNull();
    expect(await loadQuote('open answer')).toMatchObject({ authorUsername: 'author' });
    expect((await loadQuote('open answer'))?.authorDisplayName).toBeUndefined();
  });

  it.each(['', 'a/b', '..', '__name__', 5, null, undefined, { id: 'run' }])(
    'is hidden and breaks no list when its step is %j',
    async (stepId) => {
      storeAnswer('forged', {
        inspiredBy: { stepId, authorId: 'author', authorUsername: 'author', excerpt: 'Forged' },
      });
      storeAnswer('answer', inspiredBy('run', 'author'));

      expect(await loadQuote('forged')).toBeNull();
      expect(await loadQuote('answer')).toMatchObject({ stepId: 'run' });
    },
  );
});
