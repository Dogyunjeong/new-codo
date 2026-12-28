import { beforeEach, describe, expect, it, vi } from 'vitest';
import FirestoreFeedController from '../../../../packages/shared-api-controllers/src/firestore/FirestoreFeedController.mts';
import { isLastStepOfJourney } from '../../../../packages/shared-api-controllers/src/firestore/stepStories.mts';
import type {
  StepDetails,
  StepStoryPage,
} from '../../../../packages/shared-api-controllers/src/firestore/types.mts';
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

beforeEach(() => {
  resetServer();
  server.uid = 'reader';
  storeUsers('author', 'reader', 'other');
  storeJourney('runs', { userId: 'author' });
  storeJourney('walks', { userId: 'other' });
  storeFollow('author');
});

describe('the stories on Home', () => {
  it('shows the newest step of each journey, with the step before it and what it led to', async () => {
    storeStep('run-1', { ...inRuns, createdAt: day(1) });
    storeStep('secret-run', { ...inRuns, ...privateStep, createdAt: day(2) });
    storeStep('run-2', { ...inRuns, createdAt: day(3) });
    storeStep('walk', {
      userId: 'other',
      journeyId: 'walks',
      createdAt: day(4),
      ...inspiredBy('run-2', 'author'),
    });

    const page = await feed.getForYouStories();
    expect(getIds(page)).toEqual(['walk', 'run-2']);
    expect(page.nextCursor).toBeNull();
    expect(page.stories[0]).toMatchObject({ previousStep: null, outcome: { peopleCount: 0 } });
    expect(page.stories[1]).toMatchObject({
      previousStep: { stepId: 'run-1' },
      outcome: { peopleCount: 1, latestStep: { stepId: 'walk' } },
    });
    expect(getIds(await feed.getFollowingStories())).toEqual(['run-2']);
  });

  it('goes on after the whole page, not after its last story', async () => {
    Array.from({ length: 25 }, (_, index) =>
      storeStep(`run-${index}`, { ...inRuns, createdAt: day(index + 1) }),
    );
    storeStep('first-walk', { userId: 'other', journeyId: 'walks', createdAt: day(0) });
    storeFollow('other');

    const loadBothPages = async (loadPage: (cursor?: string) => Promise<StepStoryPage>) => {
      const firstPage = await loadPage();
      const secondPage = await loadPage(firstPage.nextCursor ?? undefined);
      return [getIds(firstPage), getIds(secondPage), secondPage.nextCursor];
    };

    const expectedPages = [['run-24'], ['run-4', 'first-walk'], null];
    expect(await loadBothPages(feed.getForYouStories)).toEqual(expectedPages);
    expect(await loadBothPages(feed.getFollowingStories)).toEqual(expectedPages);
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

  it('shows nothing of people hidden by a block', async () => {
    storeBlock('author', 'reader');
    storeStep('run', { ...inRuns, createdAt: day(1) });

    expect(await feed.getForYouStories()).toEqual({ stories: [], nextCursor: null });
    expect(await feed.getFollowingStories()).toEqual({ stories: [], nextCursor: null });
  });

  it('shows the own private step before an own story', async () => {
    server.uid = 'author';
    storeStep('secret-run', { ...inRuns, ...privateStep, createdAt: day(1) });
    storeStep('run', { ...inRuns, createdAt: day(2) });

    expect((await feed.getForYouStories()).stories).toMatchObject([
      { id: 'run', previousStep: { stepId: 'secret-run', isPrivate: true } },
    ]);
  });
});

describe('whether a story is the last step of its journey', () => {
  const inJourney = (lastStepAt: Date | null) => ({ lastStepAt }) as StepDetails['journey'];

  it('is false only when a later step happened', () => {
    const journey = inJourney(day(3));

    expect(isLastStepOfJourney({ journey, happenedAt: day(2) })).toBe(false);
    expect(isLastStepOfJourney({ journey, happenedAt: day(3) })).toBe(true);
    expect(isLastStepOfJourney({ journey, happenedAt: day(4) })).toBe(true);
  });

  it('is true without a journey or without its last date', () => {
    expect(isLastStepOfJourney({ journey: null, happenedAt: day(2) })).toBe(true);
    expect(isLastStepOfJourney({ journey: inJourney(null), happenedAt: day(2) })).toBe(true);
  });

  it('is told with every story', async () => {
    storeStep('run', { ...inRuns, createdAt: day(1) });

    expect((await feed.getForYouStories()).stories).toMatchObject([
      { id: 'run', isLastStep: true },
    ]);
  });
});
