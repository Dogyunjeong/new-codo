import { expect, test, type Page } from '@playwright/test';
import { deleteAccountTestIds } from '../../../src/components/profile/deleteAccount/deleteAccountTestIds';
import { findAccountsByEmail } from '../auth/helpers/emulatorAccounts';
import { addGoogleAccountInPopup, signInWithNewGoogleAccount } from '../auth/helpers/googlePopup';
import { createTestPerson, type TestPerson } from '../auth/helpers/testPerson';
import {
  expectHomeWithoutUsernameScreen,
  pressUseThisUsername,
  readSuggestedUsername,
} from '../auth/helpers/usernameScreen';
import {
  expectAccountDeleted,
  getDialog,
  getMessage,
  openDeleteAccount,
  pressDelete,
} from './deleteAccountPage';
import { removeAccountsWithEmail } from './deleteAccountPeople';

let person: TestPerson;
let otherPerson: TestPerson;

const openGoogleConfirmation = async (page: Page): Promise<Page> => {
  const popupOpened = page.waitForEvent('popup');
  await page.getByTestId(deleteAccountTestIds.googleButton).click();
  return popupOpened;
};

/** The emulator's page lists the Google accounts it already knows. */
const chooseKnownGoogleAccount = async (popup: Page, email: string): Promise<void> => {
  await expect(async () => {
    await popup.getByText(email).click({ timeout: 1000 });
    await expect.poll(() => popup.isClosed(), { timeout: 2000 }).toBe(true);
  }).toPass();
};

test.beforeEach(async ({ page }) => {
  person = createTestPerson();
  otherPerson = createTestPerson();
  await signInWithNewGoogleAccount(page, person);
  await readSuggestedUsername(page);
  await pressUseThisUsername(page);
  await expectHomeWithoutUsernameScreen(page);
  await openDeleteAccount(page);
});

test.afterEach(async ({ request }) => {
  await removeAccountsWithEmail(request, person.email);
  await removeAccountsWithEmail(request, otherPerson.email);
});

test('a Google account confirms with Google instead of a password', async ({ page, request }) => {
  await expect(page.getByTestId(deleteAccountTestIds.passwordInput)).toHaveCount(0);
  await expect(page.getByTestId(deleteAccountTestIds.appleButton)).toHaveCount(0);

  await chooseKnownGoogleAccount(await openGoogleConfirmation(page), person.email);
  await pressDelete(page);
  await expectAccountDeleted(page);
  expect(await findAccountsByEmail(request, person.email)).toEqual([]);
});

test('closing Google or choosing another account deletes nothing', async ({ page, request }) => {
  const closedPopup = await openGoogleConfirmation(page);
  await closedPopup.waitForLoadState();
  await closedPopup.close();
  await expect(getMessage(page)).toContainText('You closed Google');

  await addGoogleAccountInPopup(await openGoogleConfirmation(page), otherPerson);
  await expect(getMessage(page)).toContainText('That’s a different Google account.');
  await expect(getDialog(page)).toHaveCount(0);
  expect(await findAccountsByEmail(request, person.email)).toHaveLength(1);
});
