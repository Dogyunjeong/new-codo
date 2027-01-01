import type { CreateStepRequest } from '@base/shared-types';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { daysAgo } from '../support/daysAgo.mts';
import type { EmulatorUser } from '../support/emulatorUser.mts';
import { setUpEmulatorUsers } from '../support/emulatorUsers.mts';
import { createJourneyWithStep, stepRequest } from '../support/journeyWithStep.mts';
import { toPhotos, toPhotoUrl } from '../support/photos.mts';
import { readStoredUser } from '../support/storedUser.mts';

const connection = vi.hoisted(() => ({
  endsAfterSaving: false,
  isAnswerLost: false,
  isEveryTransactionRepeated: false,
  isLost: false,
}));

// The real SDK, except that the connection can end right after something was saved,
// before or after the app hears that it was.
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
    getDocFromServer: failWhenLost(firestore.getDocFromServer),
    getDocsFromServer: failWhenLost(firestore.getDocsFromServer),
    runTransaction: async (...args: Parameters<typeof firestore.runTransaction>) => {
      const firstResult = await firestore.runTransaction(...args);
      const result = connection.isEveryTransactionRepeated
        ? await firestore.runTransaction(...args)
        : firstResult;
      connection.isLost = connection.endsAfterSaving;

      if (connection.isAnswerLost) {
        throw new Error('answer lost');
      }

      return result;
    },
  };
});

const createUsers = setUpEmulatorUsers();

afterEach(() => {
  connection.endsAfterSaving = false;
  connection.isAnswerLost = false;
  connection.isEveryTransactionRepeated = false;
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

/** Saves the step, but the app only hears that it failed. */
const shareWithLostAnswer = async (owner: EmulatorUser, request: CreateStepRequest) => {
  connection.isAnswerLost = true;
  await expect(owner.posts.createStep(request)).rejects.toThrow('answer lost');
  connection.isAnswerLost = false;
};

describe('trying again after a step was saved but the answer got lost', () => {
  it('saves the step once, with the text and photos of the last try', async () => {
    const [owner] = await createUsers('owner');
    const { journey } = await owner.profiles.createJourney({ title: 'Runs', description: '' });
    const firstTry = stepRequest(journey.id, {
      stepId: owner.posts.createStepId(),
      content: 'Ran five.',
      linkUrl: 'https://example.com',
      mediaFiles: toPhotos('first'),
    });

    await shareWithLostAnswer(owner, firstTry);
    const step = await owner.posts.createStep({
      ...firstTry,
      content: 'Ran six.',
      linkUrl: undefined,
      mediaFiles: toPhotos('second'),
    });

    const storedSteps = await owner.posts.getJourneySteps(journey.id);
    expect(storedSteps).toHaveLength(1);
    expect(storedSteps[0]).toMatchObject({
      id: firstTry.stepId,
      content: 'Ran six.',
      photoUrls: [toPhotoUrl('second')],
    });
    expect(storedSteps[0].linkUrl).toBeUndefined();
    expect(step.journey?.stepsCount).toBe(1);
    expect(await owner.profiles.getJourneySummary(journey.id)).toMatchObject({
      stepsCount: 1,
      coverImageUrl: toPhotoUrl('second'),
    });
    expect((await owner.profiles.getProfile(owner.uid))?.stepsCount).toBe(1);
  });

  it('goes back to the cover before it when the photos were removed', async () => {
    const [owner] = await createUsers('owner');
    const { journey } = await owner.profiles.createJourney({ title: 'Runs', description: '' });
    await owner.posts.createStep(stepRequest(journey.id, { mediaFiles: toPhotos('older') }));
    const firstTry = stepRequest(journey.id, {
      stepId: owner.posts.createStepId(),
      mediaFiles: toPhotos('removed'),
    });

    await shareWithLostAnswer(owner, firstTry);
    await owner.posts.createStep({ ...firstTry, mediaFiles: [] });

    expect(await owner.profiles.getJourneySummary(journey.id)).toMatchObject({
      stepsCount: 2,
      coverImageUrl: toPhotoUrl('older'),
    });
  });

  it('moves the step when another journey was chosen', async () => {
    const [owner] = await createUsers('owner');
    const [{ journey: firstJourney }, { journey: chosenJourney }] = await Promise.all([
      owner.profiles.createJourney({ title: 'Runs', description: '' }),
      owner.profiles.createJourney({ title: 'Swims', description: '', isPrivate: true }),
    ]);
    const firstTry = stepRequest(firstJourney.id, {
      stepId: owner.posts.createStepId(),
      mediaFiles: toPhotos('moved'),
    });

    await shareWithLostAnswer(owner, firstTry);
    await owner.posts.createStep({ ...firstTry, journeyId: chosenJourney.id });

    expect(await owner.posts.getJourneySteps(firstJourney.id)).toEqual([]);
    expect(await owner.posts.getJourneySteps(chosenJourney.id)).toHaveLength(1);
    const [firstSummary, chosenSummary] = await Promise.all([
      owner.profiles.getJourneySummary(firstJourney.id),
      owner.profiles.getJourneySummary(chosenJourney.id),
    ]);
    expect(firstSummary?.stepsCount).toBe(0);
    expect(firstSummary?.coverImageUrl).toBeUndefined();
    expect(chosenSummary).toMatchObject({ stepsCount: 1, coverImageUrl: toPhotoUrl('moved') });
    expect((await owner.profiles.getProfile(owner.uid))?.stepsCount).toBe(1);
  });

  it('takes over another day, and that only the author may see the step', async () => {
    const [owner, reader] = await createUsers('owner', 'reader');
    const { journey } = await owner.profiles.createJourney({ title: 'Runs', description: '' });
    const firstTry = stepRequest(journey.id, {
      stepId: owner.posts.createStepId(),
      mediaFiles: toPhotos('private now'),
    });

    await shareWithLostAnswer(owner, firstTry);
    const step = await owner.posts.createStep({
      ...firstTry,
      isPrivate: true,
      happenedAt: daysAgo(2),
    });

    expect(step.happenedAt.toDateString()).toBe(daysAgo(2).toDateString());
    expect(step).toMatchObject({
      isPrivate: true,
      journey: { stepsCount: 1 },
    });
    const journeyForReader = await reader.profiles.getJourneySummary(journey.id);
    expect(journeyForReader).toMatchObject({ stepsCount: 0, lastStepAt: null });
    expect(journeyForReader?.coverImageUrl).toBeUndefined();
    expect((await reader.profiles.getProfile(owner.uid))?.stepsCount).toBe(0);
  });

  it('takes over a removed inspiration and keeps the likes', async () => {
    const [owner, reader] = await createUsers('owner', 'reader');
    const { journey } = await owner.profiles.createJourney({ title: 'Runs', description: '' });
    const { step: inspiringStep } = await createJourneyWithStep(reader);
    const stepId = owner.posts.createStepId();
    const firstTry = stepRequest(journey.id, { stepId, inspiredFromStepId: inspiringStep.id });

    await shareWithLostAnswer(owner, firstTry);
    await reader.reactions.setStepLiked(stepId, true);
    await owner.posts.createStep({ ...firstTry, inspiredFromStepId: undefined });

    expect(await owner.posts.getStep(stepId)).toMatchObject({ inspiredBy: null, likesCount: 1 });
    expect(await owner.posts.getRelatedSteps()).toEqual([]);
  });

  it('knows which photos the saved step shows', async () => {
    const [owner] = await createUsers('owner');
    const { journey } = await owner.profiles.createJourney({ title: 'Runs', description: '' });
    const stepId = owner.posts.createStepId();
    const [usedPhoto, unusedPhoto] = toPhotos('used', 'unused');
    const photos = [usedPhoto, unusedPhoto];

    expect(await owner.posts.getPhotosNotInStep(stepId, photos)).toEqual(photos);

    await shareWithLostAnswer(owner, stepRequest(journey.id, { stepId, mediaFiles: [usedPhoto] }));
    expect(await owner.posts.getPhotosNotInStep(stepId, photos)).toEqual([unusedPhoto]);

    connection.isLost = true;
    await expect(owner.posts.getPhotosNotInStep(stepId, photos)).rejects.toThrow('connection lost');
  });
});

// The SDK does so itself when the answer to a transaction got lost.
it('counts a step once when every transaction runs twice', async () => {
  const [owner, reader] = await createUsers('owner', 'reader');
  const { journey } = await owner.profiles.createJourney({ title: 'Runs', description: '' });
  const loadCounts = () =>
    Promise.all(
      [owner, reader].map(async ({ profiles }) => {
        const [summary, profile] = await Promise.all([
          profiles.getJourneySummary(journey.id),
          profiles.getProfile(owner.uid),
        ]);
        return [summary?.stepsCount, profile?.stepsCount];
      }),
    );

  connection.isEveryTransactionRepeated = true;
  const step = await owner.posts.createStep(stepRequest(journey.id));
  await owner.posts.createStep(stepRequest(journey.id, { isPrivate: true }));
  expect(await loadCounts()).toEqual([
    [2, 2],
    [1, 1],
  ]);

  await owner.posts.setStepPrivate(step.id, true);
  expect(await loadCounts()).toEqual([
    [2, 2],
    [0, 0],
  ]);

  await owner.posts.setStepPrivate(step.id, false);
  await owner.posts.deleteStep(step.id);
  expect(await loadCounts()).toEqual([
    [1, 1],
    [0, 0],
  ]);

  await owner.profiles.deleteJourney(journey.id);
  expect(await readStoredUser(owner)).toMatchObject({
    stepsCount: 0,
    journeysCount: 0,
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
