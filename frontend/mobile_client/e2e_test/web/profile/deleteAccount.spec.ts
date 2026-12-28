import { expect, test } from '@playwright/test';
import { deleteAccountTestIds } from '../../../src/components/profile/deleteAccount/deleteAccountTestIds';
import { settingsTestIds } from '../../../src/components/profile/settings/settingsTestIds';
import { testIds } from '../../../src/constants/testIds';
import { submitSignUpForm } from '../auth/helpers/authForms';
import { findAccountsByEmail } from '../auth/helpers/emulatorAccounts';
import { createTestPerson as createPersonDetails } from '../auth/helpers/testPerson';
import { signIn } from '../helpers/signIn';
import {
  DELETE_LOGIN_REQUESTS,
  enterPassword,
  expectAccountDeleted,
  getDialog,
  getMessage,
  openDeleteAccount,
  PASSWORD_REQUESTS,
  pressDelete,
  refuseAuthRequests,
} from './deleteAccountPage';
import {
  createLeavingPerson,
  findExistingDocuments,
  type LeavingPerson,
  removeLeavingPerson,
} from './deleteAccountPeople';

let leaving: LeavingPerson;

test.beforeEach(async ({ page, request }) => {
  leaving = await createLeavingPerson(request);
  await signIn(page, leaving.person.credentials);
  await openDeleteAccount(page);
});

test.afterEach(async ({ request }) => {
  await removeLeavingPerson(request, leaving);
});

test('deletes the login, the content and what the browser kept', async ({ page, request }) => {
  const { userId, credentials } = leaving.person;
  await page.evaluate(
    ([draftKey, journeyKey]) => {
      window.localStorage.setItem(draftKey, '{}');
      window.localStorage.setItem(journeyKey, 'some-journey');
    },
    [`new-step:draft:${userId}`, `new-step:last-used-journey:${userId}`],
  );

  await enterPassword(page, credentials.password);
  await pressDelete(page);
  await expectAccountDeleted(page);

  expect(await findAccountsByEmail(request, credentials.email)).toEqual([]);
  expect(await findExistingDocuments(request, leaving.documentPaths)).toEqual([]);
  await expect
    .poll(() =>
      page.evaluate(
        (deletedUserId) =>
          Object.entries(window.localStorage)
            .filter((entry) => entry.join().includes(deletedUserId))
            .map(([key]) => key),
        userId,
      ),
    )
    .toEqual([]);

  await page.goto('/auth/signup');
  await submitSignUpForm(page, { ...createPersonDetails(), ...credentials });
  await expect(page.getByTestId(testIds.navigation.homeTab)).toBeVisible();
  const [newAccount] = await findAccountsByEmail(request, credentials.email);
  expect(newAccount.localId).not.toBe(userId);
});

test('a wrong password deletes nothing, and the right one works afterwards', async ({
  page,
  request,
}) => {
  await page.getByTestId(deleteAccountTestIds.continueButton).click();
  await expect(page.getByText('Enter your password.')).toBeVisible();

  await enterPassword(page, 'not-the-password');
  await expect(page.getByText('That password is wrong. Try again.')).toBeVisible();
  await expect(getDialog(page)).toHaveCount(0);
  expect(await findExistingDocuments(request, leaving.documentPaths)).toEqual(
    leaving.documentPaths,
  );

  await enterPassword(page, leaving.person.credentials.password);
  await expect(getDialog(page)).toBeVisible();
});

test('Keep Account deletes nothing and leads back to Settings', async ({ page, request }) => {
  await enterPassword(page, leaving.person.credentials.password);
  await page.getByTestId(testIds.common.cancelButton).click();
  await expect(getDialog(page)).toHaveCount(0);

  await page.getByTestId(`${deleteAccountTestIds.header}-back-button`).click();
  await expect(page.getByTestId(settingsTestIds.deleteAccountRow)).toBeVisible();
  expect(await findExistingDocuments(request, leaving.documentPaths)).toEqual(
    leaving.documentPaths,
  );
});

test('offline it says so, and trying again works', async ({ page, context, request }) => {
  await context.setOffline(true);
  await enterPassword(page, leaving.person.credentials.password);
  await expect(getMessage(page)).toContainText('You’re offline.');
  expect(await findExistingDocuments(request, leaving.documentPaths)).toEqual(
    leaving.documentPaths,
  );

  await context.setOffline(false);
  await enterPassword(page, leaving.person.credentials.password);
  await expect(getMessage(page)).toHaveCount(0);
  await pressDelete(page);
  await expectAccountDeleted(page);
});

test('too many wrong passwords are explained', async ({ page }) => {
  await refuseAuthRequests(page, PASSWORD_REQUESTS, 'TOO_MANY_ATTEMPTS_TRY_LATER');
  await enterPassword(page, 'not-the-password');

  await expect(getMessage(page)).toContainText('Too many attempts.');
});

test('it can’t be left or pressed twice while it runs', async ({ page }) => {
  let deleteLoginCount = 0;
  let letDeletionEnd = () => {};
  const deletionMayEnd = new Promise<void>((resolve) => {
    letDeletionEnd = resolve;
  });
  await page.route(DELETE_LOGIN_REQUESTS, async (route) => {
    // The browser first asks whether the page may send it.
    if (route.request().method() === 'POST') {
      deleteLoginCount += 1;
    }

    await deletionMayEnd;
    await route.continue();
  });

  await enterPassword(page, leaving.person.credentials.password);
  await pressDelete(page);

  await expect(getDialog(page)).toContainText('Deleting your account…');
  await expect(page.getByTestId(testIds.common.confirmButton)).toBeDisabled();
  await expect(page.getByTestId(testIds.common.cancelButton)).toBeDisabled();
  await page.keyboard.press('Escape');
  await page.evaluate(() => window.history.back());
  await page.waitForTimeout(1000);
  await expect(getDialog(page)).toContainText('Deleting your account…');
  await expect(page).toHaveURL(/\/delete-account$/);

  letDeletionEnd();
  await expectAccountDeleted(page);
  expect(deleteLoginCount).toBe(1);
});
