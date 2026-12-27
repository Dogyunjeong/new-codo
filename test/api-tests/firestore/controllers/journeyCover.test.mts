import { FileTypes } from '@base/shared-types';
import { expect, it } from 'vitest';
import { setUpEmulatorUsers } from '../support/emulatorUsers.mts';
import { stepRequest } from '../support/journeyWithStep.mts';

const createUsers = setUpEmulatorUsers();

const toPhotoUrl = (name: string): string => `https://example.com/${name}.png`;

const toPhotos = (...names: string[]): FileTypes.UploadedMediaFile[] =>
  names.map((name) => ({
    type: FileTypes.MediaType.IMAGE,
    originalUrl: toPhotoUrl(name),
    gcsUrl: toPhotoUrl(name),
  }));

it('keeps the newest step photo as the cover while steps come and go', async () => {
  const [owner] = await createUsers('owner');
  const { journey } = await owner.profiles.createJourney({ title: 'Runs', description: '' });
  const addStep = (...photoNames: string[]) =>
    owner.posts.createStep(stepRequest(journey.id, { mediaFiles: toPhotos(...photoNames) }));
  const expectCover = async (coverUrl: string | undefined) => {
    const summary = await owner.profiles.getJourneySummary(journey.id);
    expect(summary?.coverImageUrl).toBe(coverUrl);
  };

  const oldestStep = await addStep('oldest');
  await expectCover(toPhotoUrl('oldest'));

  const middleStep = await addStep('middle-1', 'middle-2');
  await expectCover(toPhotoUrl('middle-1'));

  const newestStep = await addStep('newest');
  const stepWithoutPhoto = await addStep();
  await expectCover(toPhotoUrl('newest'));

  // Not the cover, so nothing changes.
  await owner.posts.deleteStep(oldestStep.id);
  await expectCover(toPhotoUrl('newest'));

  // Goes back to the first photo of the step before, past the one without photos.
  await owner.posts.deleteStep(newestStep.id);
  await expectCover(toPhotoUrl('middle-1'));

  await owner.posts.deleteStep(stepWithoutPhoto.id);
  await expectCover(toPhotoUrl('middle-1'));

  await owner.posts.deleteStep(middleStep.id);
  await expectCover(undefined);
});
