import { beforeEach, describe, expect, it, vi } from 'vitest';
import FirestoreFeedController from '../../../../packages/shared-api-controllers/src/firestore/FirestoreFeedController.mts';
import type { StepStoryPage } from '../../../../packages/shared-api-controllers/src/firestore/types.mts';
import { resetServer, server, storedContext } from '../support/storedDocuments.mts';
import {
  day,
  privateStep,
  storeBlock,
  storeJourney,
  storeStep,
  storeUsers,
} from '../support/storedSteps.mts';

vi.mock('firebase/firestore', async (importOriginal) => {
  const { readFromStoredDocuments } = await import('../support/storedDocuments.mts');
  return readFromStoredDocuments(await importOriginal());
});

const feed = new FirestoreFeedController(storedContext);
const inRuns = { userId: 'author', journeyId: 'runs' };

const storeFollow = (followingId: string): void => {
  server.documents.set(`follows/reader_${followingId}`, { followerId: 'reader', followingId });
};

const getIds = ({ stories }: StepStoryPage): string[] => stories.map(({ id }) => id);

type LoadStoryPage = (cursor?: string) => Promise<StepStoryPage>;

const loadHealthStories: LoadStoryPage = (cursor) => feed.getCategoryStories('health', cursor);

const storyFeeds: [string, LoadStoryPage][] = [
  ['for-you', feed.getForYouStories],
  ['following', feed.getFollowingStories],
  ['category', loadHealthStories],
];

beforeEach(() => {
  resetServer();
  server.uid = 'reader';
  storeUsers('author', 'reader', 'other');
  storeJourney('runs', { userId: 'author' });
  storeJourney('walks', { userId: 'other' });
  storeFollow('author');
});

describe('the stories on Home', () => {
  it('shows the newest step of each journey', async () => {
    storeStep('run-1', { ...inRuns, createdAt: day(1) });
    storeStep('run-2', { ...inRuns, createdAt: day(3) });
    storeStep('walk', { userId: 'other', journeyId: 'walks', createdAt: day(4) });

    const page = await feed.getForYouStories();
    expect(getIds(page)).toEqual(['walk', 'run-2']);
    expect(page.nextCursor).toBeNull();
    expect(getIds(await loadHealthStories())).toEqual(['walk', 'run-2']);
    expect(getIds(await feed.getFollowingStories())).toEqual(['run-2']);
  });

  it.each(storyFeeds)(
    'goes on after the whole %s page, not its last story',
    async (_, loadPage) => {
      Array.from({ length: 25 }, (_, index) =>
        storeStep(`run-${index}`, { ...inRuns, createdAt: day(index + 1) }),
      );
      storeStep('first-walk', { userId: 'other', journeyId: 'walks', createdAt: day(0) });
      storeFollow('other');

      const firstPage = await loadPage();
      const secondPage = await loadPage(firstPage.nextCursor ?? undefined);
      expect(getIds(firstPage)).toEqual(['run-24']);
      expect(getIds(secondPage)).toEqual(['run-4', 'first-walk']);
      expect(secondPage.nextCursor).toBeNull();
    },
  );

  it.each(storyFeeds)('keeps the partner app of a step in the %s feed', async (_, loadPage) => {
    storeStep('run', { ...inRuns, createdAt: day(1), source: 'woojoolearn' });

    expect((await loadPage()).stories).toMatchObject([{ id: 'run', source: 'woojoolearn' }]);
  });

  it('puts the interests of the reader first', async () => {
    server.documents.set('users/reader', { username: 'reader', interests: ['career'] });
    storeStep('job', { ...inRuns, createdAt: day(1), journeyCategory: 'career' });
    storeStep('walk', { userId: 'other', journeyId: 'walks', createdAt: day(2) });

    expect(getIds(await feed.getForYouStories())).toEqual(['job', 'walk']);
  });

  it('keeps every old step that names no journey', async () => {
    storeStep('old-1', { userId: 'author', createdAt: day(1) });
    storeStep('old-2', { userId: 'author', createdAt: day(2) });

    expect(getIds(await feed.getForYouStories())).toEqual(['old-2', 'old-1']);
  });

  it('shows only the picked category, and no private steps from it', async () => {
    storeStep('job', { ...inRuns, createdAt: day(1), journeyCategory: 'career' });
    storeStep('secret-job', {
      ...inRuns,
      ...privateStep,
      createdAt: day(2),
      journeyCategory: 'career',
    });
    storeStep('walk', { userId: 'other', journeyId: 'walks', createdAt: day(3) });

    expect(getIds(await feed.getCategoryStories('career'))).toEqual(['job']);
    expect(getIds(await loadHealthStories())).toEqual(['walk']);
    expect(await feed.getCategoryStories('learning')).toEqual({ stories: [], nextCursor: null });
  });

  it.each(storyFeeds)('shows no %s stories of people hidden by a block', async (_, loadPage) => {
    storeStep('run', { ...inRuns, createdAt: day(1) });
    expect(getIds(await loadPage())).toEqual(['run']);

    storeBlock('author', 'reader');
    expect(await loadPage()).toEqual({ stories: [], nextCursor: null });

    server.documents.delete('blocks/author_reader');
    storeBlock('reader', 'author');
    expect(await loadPage()).toEqual({ stories: [], nextCursor: null });
  });
});

describe('the steps of the journey before a story', () => {
  const loadJourneyStepIds = async (loadPage: LoadStoryPage): Promise<string[][]> =>
    (await loadPage()).stories.map(({ journeySteps }) => journeySteps.map(({ stepId }) => stepId));

  it.each(storyFeeds)('are the last six, first one first, in the %s feed', async (_, loadPage) => {
    Array.from({ length: 8 }, (_unused, index) =>
      storeStep(`run-${index}`, { ...inRuns, createdAt: day(index) }),
    );

    expect(await loadJourneyStepIds(loadPage)).toEqual([
      ['run-1', 'run-2', 'run-3', 'run-4', 'run-5', 'run-6'],
    ]);
  });

  it('go by the day they are about, and leave out what happened later', async () => {
    storeStep('second', { ...inRuns, createdAt: day(1), happenedAt: day(-2) });
    storeStep('first', { ...inRuns, createdAt: day(2), happenedAt: day(-5) });
    storeStep('later', { ...inRuns, createdAt: day(3) });
    storeStep('same day', { ...inRuns, createdAt: day(4), happenedAt: day(-1) });
    storeStep('story', { ...inRuns, createdAt: day(5), happenedAt: day(-1) });

    expect(await loadJourneyStepIds(feed.getForYouStories)).toEqual([
      ['first', 'second', 'same day'],
    ]);
  });

  it.each([
    ['a reader', 'reader'],
    ['the owner', 'author'],
    ['nobody signed in', null],
  ])('are never private ones, for %s', async (_, uid) => {
    server.uid = uid;
    storeStep('run-1', { ...inRuns, createdAt: day(1) });
    Array.from({ length: 6 }, (_unused, index) =>
      storeStep(`secret-${index}`, { ...inRuns, ...privateStep, createdAt: day(index + 2) }),
    );
    storeStep('run-2', { ...inRuns, createdAt: day(9) });

    // The private ones do not take the place of public ones either.
    expect(await loadJourneyStepIds(feed.getForYouStories)).toEqual([['run-1']]);
    expect(await loadJourneyStepIds(loadHealthStories)).toEqual([['run-1']]);
  });

  it('belong to the same journey', async () => {
    storeStep('run', { ...inRuns, createdAt: day(1) });
    storeStep('swim', { userId: 'author', journeyId: 'swims', createdAt: day(2) });

    expect(await loadJourneyStepIds(feed.getForYouStories)).toEqual([[], []]);
  });

  it('are none for an old step that names no journey', async () => {
    storeStep('old-1', { userId: 'author', createdAt: day(1) });
    storeStep('old-2', { userId: 'author', createdAt: day(2) });

    expect(await loadJourneyStepIds(feed.getForYouStories)).toEqual([[], []]);
  });

  it('tell enough to stand alone', async () => {
    storeStep('run-1', { ...inRuns, createdAt: day(1) });
    storeStep('run-2', { ...inRuns, createdAt: day(2) });

    const [{ journeySteps }] = (await feed.getForYouStories()).stories;
    expect(journeySteps).toEqual([
      {
        stepId: 'run-1',
        author: { userId: 'author', username: 'author', displayName: 'Name of author' },
        excerpt: 'Words of run-1',
        hasPhotos: false,
        isPrivate: false,
        happenedAt: day(1),
      },
    ]);
  });
});
