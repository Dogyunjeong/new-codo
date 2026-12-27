import { expect, test } from '@playwright/test';
import { testIds } from '../../../src/constants/testIds';
import { findAccountsByEmail } from './helpers/emulatorAccounts';
import { findProfilesByDisplayName } from './helpers/emulatorProfiles';
import { openGooglePopup, signInWithNewGoogleAccount } from './helpers/googlePopup';
import { createTestPerson } from './helpers/testPerson';
import {
  expectHomeWithoutUsernameScreen,
  pressUseThisUsername,
  readSuggestedUsername,
} from './helpers/usernameScreen';

test('a first Google sign-in creates the account and the profile', async ({ page, request }) => {
  const person = createTestPerson();

  await signInWithNewGoogleAccount(page, person);
  await readSuggestedUsername(page);
  await pressUseThisUsername(page);
  await expectHomeWithoutUsernameScreen(page);

  const accounts = await findAccountsByEmail(request, person.email);
  const profiles = await findProfilesByDisplayName(request, person.displayName);

  expect(accounts).toHaveLength(1);
  expect(profiles).toHaveLength(1);
  expect(profiles[0].name.endsWith(`/users/${accounts[0].localId}`)).toBe(true);
  expect(JSON.stringify(profiles[0].fields)).not.toContain(person.email);
});

test('closing the Google popup leaves a login screen that works', async ({ page }) => {
  await page.goto('/auth/login');
  const popup = await openGooglePopup(page);
  await popup.waitForLoadState();
  await popup.close();

  await expect(page.getByTestId(testIds.auth.loginButton)).toBeEnabled();
  await expect(page.getByTestId(testIds.auth.errorMessage)).toHaveCount(0);
});

['/auth/login', '/auth/signup'].forEach((path) => {
  test(`${path} offers Google but not Apple on the web`, async ({ page }) => {
    await page.goto(path);

    await expect(page.getByTestId(testIds.auth.googleButton)).toBeVisible();
    await expect(page.getByTestId(testIds.auth.appleButton)).toHaveCount(0);
  });
});
