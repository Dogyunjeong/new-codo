import { expect, test } from '@playwright/test';
import { settingsTestIds } from '../../../src/components/profile/settings/settingsTestIds';
import { testIds } from '../../../src/constants/testIds';
import { createTestPerson } from '../support/testPeople';
import { hasWatchedElementAppeared, watchForElement } from '../support/watchedElement';
import { submitLogInForm } from './helpers/authForms';

test.beforeEach(async ({ page }) => {
  const person = await createTestPerson();

  await page.goto('/auth/login');
  await submitLogInForm(page, person);
  await expect(page.getByTestId(testIds.navigation.homeTab)).toBeVisible();
});

test('a reload keeps the person signed in and never shows the login screen', async ({ page }) => {
  await watchForElement(page, testIds.auth.loginButton);

  await page.reload();

  await expect(page.getByTestId(testIds.navigation.homeTab)).toBeVisible();
  await expect(page.getByTestId(testIds.auth.loginButton)).toHaveCount(0);
  expect(await hasWatchedElementAppeared(page)).toBe(false);
});

test('signing out leads to login, also after a reload', async ({ page }) => {
  await page.goto('/settings');
  await page.getByTestId(settingsTestIds.logOutRow).click();
  await page.getByTestId(testIds.common.confirmButton).click();
  await expect(page.getByTestId(testIds.auth.loginButton)).toBeVisible();

  await page.goto('/');

  await expect(page.getByTestId(testIds.auth.loginButton)).toBeVisible();
  await expect(page.getByTestId(testIds.navigation.homeTab)).toHaveCount(0);
});
