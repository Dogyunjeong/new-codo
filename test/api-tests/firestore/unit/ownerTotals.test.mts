import { beforeEach, describe, expect, it, vi } from 'vitest';
import FirestoreProfileController from '../../../../packages/shared-api-controllers/src/firestore/FirestoreProfileController.mts';
import { resetServer, server, storedContext } from '../support/storedDocuments.mts';
import { day, privateStep, storeJourney, storeStep, storeUsers } from '../support/storedSteps.mts';
import { storeRightTotals } from '../support/storedTotals.mts';

vi.mock('firebase/firestore', async (importOriginal) => {
  const { readAndWriteStoredDocuments } = await import('../support/storedTransactions.mts');
  return readAndWriteStoredDocuments(await importOriginal());
});

const profiles = new FirestoreProfileController(storedContext);
const now = new Date();

beforeEach(() => {
  resetServer();
  storeUsers('owner', 'reader');
  storeJourney('runs', { userId: 'owner' });
  storeJourney('walks', { userId: 'owner' });
  storeStep('run', { userId: 'owner', journeyId: 'runs', createdAt: day(1) });
  storeStep('walk', { userId: 'owner', journeyId: 'walks', createdAt: day(1) });
  storeStep('secret', { userId: 'owner', journeyId: 'runs', ...privateStep, createdAt: now });
  storeRightTotals();
});

const withPrivateStep = { id: 'runs', stepsCount: 2, lastStepAt: now, activity: 'active' };
const withoutPrivateStep = { id: 'runs', stepsCount: 1, lastStepAt: day(1), activity: 'ongoing' };

describe.each([
  ['the owner', 'owner', withPrivateStep, 3],
  ['someone else', 'reader', withoutPrivateStep, 2],
  ['someone who is signed out', null, withoutPrivateStep, 2],
])('for %s', (_name, uid, runs, stepsOfUser) => {
  beforeEach(() => {
    server.uid = uid;
  });

  it('a journey has these steps', async () => {
    expect(await profiles.getJourneySummary('runs')).toMatchObject(runs);
    expect(await profiles.getJourneySummaries('owner')).toMatchObject([
      runs,
      { id: 'walks', stepsCount: 1, lastStepAt: day(1) },
    ]);
  });

  it('the profile has these steps', async () => {
    expect((await profiles.getProfile('owner'))?.stepsCount).toBe(stepsOfUser);
  });
});

describe('a saved profile', () => {
  beforeEach(() => {
    server.uid = 'owner';
  });

  it('comes back with the private steps counted, and stores the public count', async () => {
    const profile = await profiles.updateOwnProfile({ bio: 'Runner', interests: [] });

    expect(profile).toMatchObject({ bio: 'Runner', stepsCount: 3 });
    expect(server.documents.get('users/owner')).toMatchObject({ bio: 'Runner', stepsCount: 2 });
  });
});
