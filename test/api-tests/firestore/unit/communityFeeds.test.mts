import { beforeEach, describe, expect, it, vi } from 'vitest';
import FirestoreFeedController from '../../../../packages/shared-api-controllers/src/firestore/FirestoreFeedController.mts';
import { loadAllPages } from '../support/feedPages.mts';
import { resetServer, server, storedContext } from '../support/storedDocuments.mts';
import { day, storeJourney, storeStep, storeUsers } from '../support/storedSteps.mts';

vi.mock('firebase/firestore', async (importOriginal) => {
  const { readFromStoredDocuments } = await import('../support/storedDocuments.mts');
  return readFromStoredDocuments(await importOriginal());
});

const feed = new FirestoreFeedController(storedContext);
const inChess = { userId: 'author', journeyId: 'chess' };

beforeEach(() => {
  resetServer();
  server.uid = 'reader';
  storeUsers('author', 'reader');
  storeJourney('chess', { userId: 'author', community: 'game' });
});

describe.each([
  {
    name: 'a community',
    fields: { journeyCommunity: 'game' },
    otherFields: { journeyCommunity: 'language-learning' },
    load: (cursor?: string) => feed.getCommunitySteps('game', cursor),
  },
  {
    name: 'a partner app',
    fields: { source: 'woojoolearn' },
    otherFields: { source: 'another-app' },
    load: (cursor?: string) => feed.getPartnerAppSteps('woojoolearn', {}, cursor),
  },
  {
    name: 'one language of a partner app',
    fields: { source: 'woojoolearn', learningLanguage: 'ko' },
    otherFields: { source: 'woojoolearn', learningLanguage: 'fr' },
    load: (cursor?: string) =>
      feed.getPartnerAppSteps('woojoolearn', { learningLanguage: 'ko' }, cursor),
  },
] as const)('the steps of $name', ({ fields, otherFields, load }) => {
  it('come in pages without gaps or repeats', async () => {
    // Three steps share each time, so both page ends fall between steps of the same time.
    const stepIds = Array.from({ length: 45 }, (_, index) => `game-${10 + index}`);
    stepIds.forEach((id, index) =>
      storeStep(id, { ...inChess, ...fields, createdAt: day(Math.floor(index / 3)) }),
    );
    storeStep('other', { ...inChess, ...otherFields, createdAt: day(5) });
    storeStep('of-none', { ...inChess, createdAt: day(5) });
    storeStep('private', { ...inChess, ...fields, isPrivate: true, createdAt: day(5) });

    const pages = await loadAllPages(load);
    expect(pages.map(({ steps }) => steps.length)).toEqual([20, 20, 5]);
    expect(pages.flatMap(({ steps }) => steps.map(({ id }) => id))).toEqual([...stepIds].reverse());
  });
});
