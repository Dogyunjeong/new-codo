import { beforeEach, expect, it, vi } from 'vitest';
import FirestoreFeedController from '../../../../packages/shared-api-controllers/src/firestore/FirestoreFeedController.mts';
import type { StepPage } from '../../../../packages/shared-api-controllers/src/firestore/types.mts';
import { resetServer, server, storedContext } from '../support/storedDocuments.mts';
import { day, storeJourney, storeStep, storeUsers } from '../support/storedSteps.mts';

vi.mock('firebase/firestore', async (importOriginal) => {
  const { readFromStoredDocuments } = await import('../support/storedDocuments.mts');
  return readFromStoredDocuments(await importOriginal());
});

const feed = new FirestoreFeedController(storedContext);
const inRuns = { userId: 'author', journeyId: 'runs' };

beforeEach(() => {
  resetServer();
  server.uid = 'reader';
  storeUsers('author', 'reader');
  storeJourney('runs', { userId: 'author' });
});

const loadAllPages = async (cursor?: string): Promise<StepPage[]> => {
  const page = await feed.getCategoryFeed('health', cursor);

  if (!page.nextCursor) {
    return [page];
  }

  return [page, ...(await loadAllPages(page.nextCursor))];
};

it('pages through a category without gaps or repeats', async () => {
  // Three steps share each time, so both page ends fall between steps of the same time.
  const stepIds = Array.from({ length: 45 }, (_, index) => `run-${10 + index}`);
  stepIds.forEach((id, index) =>
    storeStep(id, { ...inRuns, createdAt: day(Math.floor(index / 3)) }),
  );
  storeStep('job', { ...inRuns, createdAt: day(5), journeyCategory: 'career' });

  const pages = await loadAllPages();
  expect(pages.map(({ steps }) => steps.length)).toEqual([20, 20, 5]);
  expect(pages.flatMap(({ steps }) => steps.map(({ id }) => id))).toEqual([...stepIds].reverse());
});
