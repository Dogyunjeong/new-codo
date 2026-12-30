import { expect, test } from '@playwright/test';
import { settingsTestIds } from '../../../src/components/profile/settings/settingsTestIds';
import { testIds } from '../../../src/constants/testIds';
import { collectConsoleErrors } from '../support/consoleErrors';
import { seededPeople } from '../support/seededPeople';
import { signIn } from '../support/signIn';

const RESET_EMAIL_REQUEST_URL = /accounts:sendOobCode/;

test.beforeEach(async ({ page }) => {
  await signIn(page, seededPeople.marcus);
  await page.goto('/settings');
});

test('shows the account and the app version', async ({ page }) => {
  const consoleErrors = collectConsoleErrors(page);

  await expect(page.getByTestId(settingsTestIds.emailRow)).toContainText(seededPeople.marcus.email);
  await expect(page.getByTestId(settingsTestIds.versionRow)).toContainText(/\d+\.\d+\.\d+/);
  expect(consoleErrors).toEqual([]);
});

test('Change Password sends the reset email and says so', async ({ page }) => {
  const resetEmailRequest = page.waitForRequest(RESET_EMAIL_REQUEST_URL);

  await page.getByTestId(settingsTestIds.changePasswordRow).click();

  expect((await resetEmailRequest).postDataJSON()).toMatchObject({
    requestType: 'PASSWORD_RESET',
    email: seededPeople.marcus.email,
  });
  await expect(page.getByTestId(testIds.common.toast)).toContainText(
    `We sent a reset link to ${seededPeople.marcus.email}`,
  );
});

test('a reset email that could not be sent is reported', async ({ page }) => {
  await page.route(RESET_EMAIL_REQUEST_URL, (route) =>
    route.fulfill({
      status: 400,
      json: { error: { code: 400, message: 'TOO_MANY_ATTEMPTS_TRY_LATER' } },
    }),
  );

  await page.getByTestId(settingsTestIds.changePasswordRow).click();

  await expect(page.getByTestId(testIds.common.toast)).toContainText('Couldn’t send the email');
  await expect(page.getByTestId(settingsTestIds.changePasswordRow)).toBeEnabled();
});

test('Log Out asks first, then leads to the login screen', async ({ page }) => {
  await page.getByTestId(settingsTestIds.logOutRow).click();
  await page.getByTestId(testIds.common.cancelButton).click();
  await expect(page.getByTestId(testIds.common.confirmDialog)).toBeHidden();
  await expect(page.getByTestId(settingsTestIds.logOutRow)).toBeVisible();

  await page.getByTestId(settingsTestIds.logOutRow).click();
  await page.getByTestId(testIds.common.confirmButton).click();
  await expect(page.getByTestId(testIds.auth.emailInput)).toBeVisible();

  await page.goto('/settings');
  await expect(page.getByTestId(testIds.auth.emailInput)).toBeVisible();
});
