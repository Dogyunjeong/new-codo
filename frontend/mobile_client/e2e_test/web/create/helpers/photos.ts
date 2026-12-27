import path from 'node:path';
import type { Page } from '@playwright/test';
import { createTestIds } from '../../../../src/components/create/createTestIds';

const IMAGES_FOLDER = path.resolve(__dirname, '../../../../assets/images');

export const PHOTO_PATHS = [
  'icon.png',
  'react-logo.png',
  'splash-icon.png',
  'adaptive-icon.png',
  'favicon.png',
].map((fileName) => path.join(IMAGES_FOLDER, fileName));

/** Chooses photos in the browser's file window, which stands in for the phone's gallery. */
export const choosePhotos = async (page: Page, photoPaths: string[]): Promise<void> => {
  const fileChooserPromise = page.waitForEvent('filechooser');
  await page.getByTestId(createTestIds.galleryButton).click();
  const fileChooser = await fileChooserPromise;
  await fileChooser.setFiles(photoPaths);
};
