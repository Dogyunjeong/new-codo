import { expect, type Page } from '@playwright/test';
import { testIds } from '../../../../src/constants/testIds';
import type { PersonDetails } from '../../support/testPeople';

export const openGooglePopup = async (page: Page): Promise<Page> => {
  const popupOpened = page.waitForEvent('popup');

  await page.getByTestId(testIds.auth.googleButton).click();
  return popupOpened;
};

/** The auth emulator shows its own page in place of Google's. */
export const addGoogleAccountInPopup = async (
  popup: Page,
  { email, displayName }: PersonDetails,
): Promise<void> => {
  const emailInput = popup.locator('#email-input');

  // The button shows before the script that makes it work has loaded, so an
  // early click does nothing.
  await expect(async () => {
    await popup.getByRole('button', { name: 'Add new account' }).click();
    await expect(emailInput).toBeVisible({ timeout: 1000 });
  }).toPass();
  await emailInput.fill(email);
  await popup.locator('#display-name-input').fill(displayName);
  await popup.locator('#sign-in').click();
};

/** Signs in from the login screen with a Google account that is new to the app. */
export const signInWithNewGoogleAccount = async (
  page: Page,
  person: PersonDetails,
): Promise<void> => {
  await page.goto('/auth/login');
  const popup = await openGooglePopup(page);

  await addGoogleAccountInPopup(popup, person);
};
