import { journeys } from '../data/journeys.mjs';
import { people } from '../data/people.mjs';
import { photoScenes } from '../data/photoScenes.mjs';
import { steps } from '../data/steps.mjs';
import { SEED_ID_PREFIX, toSeedId } from '../seedIds.mjs';
import { drawAvatar, drawLandscapePhoto } from './drawings.mjs';
import { describeSeedPhotoFile } from './seedPhotoFiles.mjs';

const drawAvatars = () =>
  people.map(({ key, avatar }) => ({
    file: describeSeedPhotoFile(toSeedId(key), 'avatar'),
    image: drawAvatar(avatar),
  }));

const drawStepPhotos = () =>
  steps.flatMap((step) => {
    const { owner } = journeys.find(({ key }) => key === step.journey);
    return (step.photos ?? []).map((photoKey) => ({
      file: describeSeedPhotoFile(toSeedId(owner), photoKey),
      image: drawLandscapePhoto(photoScenes[photoKey]),
    }));
  });

const uploadPhoto = async (bucket, { storagePath, downloadToken }, image) => {
  await bucket.file(storagePath).save(image, {
    resumable: false,
    contentType: 'image/png',
    metadata: { metadata: { firebaseStorageDownloadTokens: downloadToken } },
  });
};

const deletePhotosNoLongerUsed = async (bucket, currentStoragePaths) => {
  const [seedFiles] = await bucket.getFiles({ prefix: `media/${SEED_ID_PREFIX}` });
  const unusedSeedFiles = seedFiles.filter(
    (file) => file.name.includes(`/${SEED_ID_PREFIX}`) && !currentStoragePaths.has(file.name),
  );
  await Promise.all(unusedSeedFiles.map((file) => file.delete()));
};

const assertOpensWithoutSignIn = async ({ downloadUrl }) => {
  const response = await fetch(downloadUrl);
  const contentType = response.headers.get('content-type');

  if (response.ok && contentType === 'image/png') {
    return;
  }

  throw new Error(
    `A seed photo does not open (${response.status}, ${contentType}): ${downloadUrl}`,
  );
};

export const uploadSeedPhotos = async (bucket) => {
  const photos = [...drawAvatars(), ...drawStepPhotos()];

  await Promise.all(photos.map(({ file, image }) => uploadPhoto(bucket, file, image)));
  await deletePhotosNoLongerUsed(bucket, new Set(photos.map(({ file }) => file.storagePath)));
  await Promise.all(photos.map(({ file }) => assertOpensWithoutSignIn(file)));
};
