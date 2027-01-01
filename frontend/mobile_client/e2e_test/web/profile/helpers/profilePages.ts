import { expect, type Page } from '@playwright/test';
import { editProfileTestIds } from '../../../../src/components/profile/edit/editProfileTestIds';
import { settingsTestIds } from '../../../../src/components/profile/settings/settingsTestIds';
import { testIds } from '../../../../src/constants/testIds';

export const openOwnProfile = async (page: Page): Promise<void> => {
  await page.getByTestId(testIds.navigation.profileTab).click();
  await expect(page.getByTestId(testIds.profile.header)).toBeVisible();
};

export const openEditProfile = async (page: Page): Promise<void> => {
  await page.goto('/settings');
  await page.getByTestId(settingsTestIds.editProfileRow).click();
  await expect(page.getByTestId(editProfileTestIds.nameInput)).toBeVisible();
};

export const saveProfile = (page: Page): Promise<void> =>
  page.getByTestId(editProfileTestIds.saveButton).click();
