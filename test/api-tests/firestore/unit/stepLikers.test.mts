import { beforeEach, expect, it, vi } from 'vitest';
import { fetchJourneyLine } from '../../../../packages/shared-api-controllers/src/firestore/journeyLine.mts';
import { resetServer, server, storedContext } from '../support/storedDocuments.mts';
import { day, storeJourney, storeLikes, storeStep, storeUsers } from '../support/storedSteps.mts';

const likeRequests = vi.hoisted(() => ({ runningCount: 0, highestRunningCount: 0 }));

vi.mock('firebase/firestore', async (importOriginal) => {
  const { readFromStoredDocuments } = await import('../support/storedDocuments.mts');
  const firestore = readFromStoredDocuments(await importOriginal());

  const getDocsFromServer = async (query: { path: string }) => {
    if (!/^posts\/.*\/likes$/.test(query.path)) {
      return firestore.getDocsFromServer(query as never);
    }

    likeRequests.runningCount += 1;
    likeRequests.highestRunningCount = Math.max(
      likeRequests.highestRunningCount,
      likeRequests.runningCount,
    );
    await new Promise((resolve) => setTimeout(resolve, 1));
    likeRequests.runningCount -= 1;

    return firestore.getDocsFromServer(query as never);
  };

  return { ...firestore, getDocsFromServer };
});

beforeEach(() => {
  resetServer();
  Object.assign(likeRequests, { runningCount: 0, highestRunningCount: 0 });
});

it('asks who likes the steps of a long journey a few at a time, and mixes up none', async () => {
  const likerIds = Array.from({ length: 25 }, (_, index) => `liker${index}`);
  server.uid = 'author';
  storeUsers('author', ...likerIds);
  storeJourney('journey', { userId: 'author' });
  likerIds.forEach((likerId, index) => {
    storeStep(`step${index}`, {
      userId: 'author',
      journeyId: 'journey',
      createdAt: day(index),
      likesCount: 1,
    });
    storeLikes(`step${index}`, likerId);
  });

  const steps = await fetchJourneyLine(storedContext, 'journey');
  expect(steps.map(({ likedBy }) => likedBy.map(({ userId }) => userId))).toEqual(
    likerIds.map((likerId) => [likerId]),
  );
  expect(likeRequests.highestRunningCount).toBe(10);
});
