import type { FileChooser, Locator, Page } from '@playwright/test';
import { editProfileTestIds } from '../../../../src/components/profile/edit/editProfileTestIds';
import { STORAGE_EMULATOR_URL } from '../../support/emulatorAddresses';

/** Every request the app sends for photos. */
export const PHOTO_REQUESTS = new RegExp(`^${STORAGE_EMULATOR_URL}/v0/b/`);

export const PHOTO_FILE = {
  name: 'portrait.png',
  mimeType: 'image/png',
  // One red pixel
  buffer: Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
    'base64',
  ),
};

export const chooseProfilePhoto = async (
  page: Page,
  file: Parameters<FileChooser['setFiles']>[0],
): Promise<void> => {
  await page.getByTestId(editProfileTestIds.changePhotoButton).click();
  const fileChooserPromise = page.waitForEvent('filechooser');
  await page.getByTestId(editProfileTestIds.photoSourceButton('gallery')).click();
  await (await fileChooserPromise).setFiles(file);
};

export const getShownPhoto = (page: Page): Locator =>
  page.getByTestId(editProfileTestIds.photo).locator('img');
