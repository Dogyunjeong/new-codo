import { PROJECT_ID, STORAGE_EMULATOR_URL } from './emulatorAddresses';
import { requestAsAdmin } from './emulatorRequests';

const PHOTOS_URL = `${STORAGE_EMULATOR_URL}/storage/v1/b/${PROJECT_ID}.appspot.com/o`;

/** The names of all photos that a person uploaded, for steps and as their own picture. */
export const listPhotoNamesOfUser = async (userId: string): Promise<string[]> => {
  const folder = encodeURIComponent(`media/${userId}/`);
  const response = await requestAsAdmin(`${PHOTOS_URL}?prefix=${folder}`, 'GET');
  const { items = [] } = (await response.json()) as { items?: { name: string }[] };

  return items.map(({ name }) => name);
};

export const deletePhotosOfUser = async (userId: string): Promise<void> => {
  const photoNames = await listPhotoNamesOfUser(userId);

  await Promise.all(
    photoNames.map((name) => requestAsAdmin(`${PHOTOS_URL}/${encodeURIComponent(name)}`, 'DELETE')),
  );
};
