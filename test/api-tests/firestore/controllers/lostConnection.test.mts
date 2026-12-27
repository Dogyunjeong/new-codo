import { afterEach, expect, it, vi } from 'vitest';
import { setUpEmulatorUsers } from '../support/emulatorUsers.mts';
import { stepRequest } from '../support/journeyWithStep.mts';

const connection = vi.hoisted(() => ({ endsAfterSaving: false, isLost: false }));

// The real SDK, except that the connection can end right after something was saved.
vi.mock('firebase/firestore', async (importOriginal) => {
  const firestore = await importOriginal<typeof import('firebase/firestore')>();

  const failWhenLost =
    <Args extends unknown[], Result>(read: (...args: Args) => Promise<Result>) =>
    async (...args: Args): Promise<Result> => {
      if (connection.isLost) {
        throw new Error('connection lost');
      }

      return read(...args);
    };

  return {
    ...firestore,
    getDoc: failWhenLost(firestore.getDoc),
    getDocsFromServer: failWhenLost(firestore.getDocsFromServer),
    runTransaction: async (...args: Parameters<typeof firestore.runTransaction>) => {
      const result = await firestore.runTransaction(...args);
      connection.isLost = connection.endsAfterSaving;
      return result;
    },
  };
});

const createUsers = setUpEmulatorUsers();

afterEach(() => {
  connection.endsAfterSaving = false;
  connection.isLost = false;
});

it('reports a step as saved when the connection ends right after saving it', async () => {
  const [owner] = await createUsers('owner');
  const { journey } = await owner.profiles.createJourney({ title: 'Runs', description: '' });

  connection.endsAfterSaving = true;
  const step = await owner.posts.createStep(stepRequest(journey.id));
  await expect(owner.posts.getStep(step.id)).rejects.toThrow('connection lost');

  expect(step).toMatchObject({
    author: { userId: owner.uid, displayName: 'owner' },
    journey: { journeyId: journey.id, stepsCount: 1 },
  });
});

it('reports a profile as saved when the connection ends right after saving it', async () => {
  const [owner] = await createUsers('owner');
  const avatarUrl = 'https://example.com/avatar.png';
  const profile = { displayName: 'Mina', bio: ' Runner ', interests: ['health'] };

  connection.endsAfterSaving = true;
  const savedProfile = await owner.profiles.updateOwnProfile({ ...profile, avatarUrl });
  expect(savedProfile).toMatchObject({ displayName: 'Mina', bio: 'Runner', avatarUrl });

  connection.endsAfterSaving = false;
  connection.isLost = false;
  await owner.profiles.updateOwnProfile(profile);
  expect((await owner.profiles.getProfile(owner.uid))?.avatarUrl).toBe(avatarUrl);
});
