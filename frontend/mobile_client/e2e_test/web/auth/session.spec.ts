import { expect, test } from '@playwright/test';
import { testIds } from '../../../src/constants/testIds';
import { submitLogInForm } from './helpers/authForms';
import { registerTestPerson } from './helpers/registeredPerson';
import { hasWatchedElementAppeared, watchForElement } from './helpers/screenAppearances';
import { signOutThroughUseAuth } from './helpers/signOutThroughUseAuth';

test.beforeEach(async ({ page, request }) => {
  const person = await registerTestPerson(request);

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
  await signOutThroughUseAuth(page);
  await expect(page.getByTestId(testIds.auth.loginButton)).toBeVisible();

  await page.goto('/');

  await expect(page.getByTestId(testIds.auth.loginButton)).toBeVisible();
  await expect(page.getByTestId(testIds.navigation.homeTab)).toHaveCount(0);
});
