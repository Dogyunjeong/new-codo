import { expect, type Page } from '@playwright/test';
import { editProfileTestIds } from '../../../src/components/profile/edit/editProfileTestIds';
import { settingsTestIds } from '../../../src/components/profile/settings/settingsTestIds';

export const openEditProfile = async (page: Page): Promise<void> => {
  await page.goto('/settings');
  await page.getByTestId(settingsTestIds.editProfileRow).click();
  await expect(page.getByTestId(editProfileTestIds.nameInput)).toBeVisible();
};

export const save = (page: Page): Promise<void> =>
  page.getByTestId(editProfileTestIds.saveButton).click();
