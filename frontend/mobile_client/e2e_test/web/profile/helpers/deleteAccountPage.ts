import { expect, type Locator, type Page } from '@playwright/test';
import { deleteAccountTestIds } from '../../../../src/components/profile/deleteAccount/deleteAccountTestIds';
import { settingsTestIds } from '../../../../src/components/profile/settings/settingsTestIds';
import { testIds } from '../../../../src/constants/testIds';
import { AUTH_EMULATOR_URL } from '../../support/emulatorAddresses';

/** The last request of a deletion: it deletes the login. */
export const DELETE_LOGIN_REQUESTS = new RegExp(`^${AUTH_EMULATOR_URL}/.*accounts:delete`);

export const PASSWORD_REQUESTS = new RegExp(`^${AUTH_EMULATOR_URL}/.*accounts:signInWithPassword`);

export const getDialog = (page: Page): Locator => page.getByTestId(deleteAccountTestIds.dialog);

export const getMessage = (page: Page): Locator => page.getByTestId(testIds.auth.errorMessage);

export const openDeleteAccount = async (page: Page): Promise<void> => {
  await page.goto('/settings');
  await page.getByTestId(settingsTestIds.deleteAccountRow).click();
  await expect(page).toHaveURL(/\/delete-account$/);
};

export const enterPassword = async (page: Page, password: string): Promise<void> => {
  await page.getByTestId(deleteAccountTestIds.passwordInput).fill(password);
  await page.getByTestId(deleteAccountTestIds.continueButton).click();
};

export const pressDelete = (page: Page): Promise<void> =>
  page.getByTestId(testIds.common.confirmButton).click();

export const expectAccountDeleted = async (page: Page): Promise<void> => {
  // A message before the login screen, so a failure shows why.
  await expect(page.getByTestId(testIds.auth.loginButton)).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId(testIds.common.toast)).toContainText('Your account is deleted.');
};

/** The one screen of an account that is partly deleted, without a way back into the app. */
export const expectOnlyFinishing = async (page: Page): Promise<void> => {
  await expect(page.getByTestId(deleteAccountTestIds.logOutButton)).toBeVisible();
  await expect(page.getByTestId(deleteAccountTestIds.header)).toContainText('Finish Deleting');
  await expect(page.getByTestId(`${deleteAccountTestIds.header}-back-button`)).toHaveCount(0);
  await expect(page.getByTestId(testIds.navigation.homeTab)).toHaveCount(0);
};

/** Refuses matching requests of Firebase Auth the way the server does. */
export const refuseAuthRequests = async (
  page: Page,
  url: RegExp,
  message: string,
): Promise<void> => {
  await page.route(url, (route) =>
    route.fulfill({
      status: 400,
      headers: { 'access-control-allow-origin': '*' },
      json: { error: { code: 400, message } },
    }),
  );
};
