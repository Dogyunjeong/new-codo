import { expect, test } from '@playwright/test';
import { deleteAccountTestIds } from '../../../src/components/profile/deleteAccount/deleteAccountTestIds';
import { testIds } from '../../../src/constants/testIds';
import { submitLogInForm } from '../auth/helpers/authForms';
import { findAccountsByEmail } from '../auth/helpers/emulatorAccounts';
import { cutFirestoreOff } from '../auth/helpers/firestoreConnection';
import { signIn } from '../helpers/signIn';
import {
  DELETE_LOGIN_REQUESTS,
  enterPassword,
  expectAccountDeleted,
  expectOnlyFinishing,
  getDialog,
  getMessage,
  openDeleteAccount,
  pressDelete,
  refuseAuthRequests,
} from './deleteAccountPage';
import {
  createLeavingPerson,
  findExistingDocuments,
  type LeavingPerson,
  markDeletionAsStarted,
  removeLeavingPerson,
} from './deleteAccountPeople';

let leaving: LeavingPerson;

test.beforeEach(async ({ request }) => {
  leaving = await createLeavingPerson(request);
});

test.afterEach(async ({ request }) => {
  await removeLeavingPerson(request, leaving);
});

test('a login that could not be deleted leaves only finishing, also after a reload', async ({
  page,
  request,
}) => {
  const { credentials } = leaving.person;
  await signIn(page, credentials);
  await openDeleteAccount(page);
  await refuseAuthRequests(page, DELETE_LOGIN_REQUESTS, 'CREDENTIAL_TOO_OLD_LOGIN_AGAIN');
  await enterPassword(page, credentials.password);
  await pressDelete(page);

  await expect(getMessage(page)).toContainText(
    'Your content is gone, but your login isn’t deleted yet.',
  );
  await expectOnlyFinishing(page);
  expect(await findAccountsByEmail(request, credentials.email)).toHaveLength(1);
  // Only the mark is back, so other devices know it too.
  expect(await findExistingDocuments(request, leaving.documentPaths)).toEqual([
    `users/${leaving.person.userId}/private/account`,
  ]);

  await page.reload();
  await expectOnlyFinishing(page);
  await page.goto('/settings');
  await expectOnlyFinishing(page);

  await page.unroute(DELETE_LOGIN_REQUESTS);
  await enterPassword(page, credentials.password);
  await pressDelete(page);
  await expectAccountDeleted(page);
  expect(await findAccountsByEmail(request, credentials.email)).toEqual([]);
  expect(await findExistingDocuments(request, leaving.documentPaths)).toEqual([]);
});

test('a connection lost while deleting is explained, and a reload without it stays on the screen', async ({
  page,
  request,
}) => {
  const { credentials } = leaving.person;
  await signIn(page, credentials);
  await openDeleteAccount(page);
  await enterPassword(page, credentials.password);
  await expect(getDialog(page)).toBeVisible();
  const reconnect = await cutFirestoreOff(page);
  await pressDelete(page);

  await expect(getMessage(page)).toContainText('The connection dropped', { timeout: 60_000 });
  await expectOnlyFinishing(page);

  await page.reload();
  await expect(page.getByTestId(deleteAccountTestIds.logOutButton)).toBeVisible({
    timeout: 60_000,
  });
  await expectOnlyFinishing(page);

  await reconnect();
  await page.reload();
  // The deletion never reached the server, so the account is whole and can leave this screen again.
  await expect(page.getByTestId(`${deleteAccountTestIds.header}-back-button`)).toBeVisible({
    timeout: 60_000,
  });
  await expect(page.getByTestId(deleteAccountTestIds.header)).toContainText('Delete Account');
  await expect(page.getByTestId(deleteAccountTestIds.logOutButton)).toHaveCount(0);
  expect(await findExistingDocuments(request, leaving.documentPaths)).toEqual(
    leaving.documentPaths,
  );
  await page.goto('/');
  await expect(page.getByTestId(testIds.navigation.homeTab)).toBeVisible();
});

test('logging in to an account that another device began to delete only offers to finish', async ({
  page,
  request,
}) => {
  const { credentials } = leaving.person;
  await markDeletionAsStarted(request, leaving.person);
  await page.goto('/auth/login');
  await submitLogInForm(page, credentials);
  await expectOnlyFinishing(page);

  await page.getByTestId(deleteAccountTestIds.logOutButton).click();
  await expect(page.getByTestId(testIds.auth.loginButton)).toBeVisible();

  await submitLogInForm(page, credentials);
  await expectOnlyFinishing(page);
  await enterPassword(page, credentials.password);
  await pressDelete(page);
  await expectAccountDeleted(page);
  expect(await findExistingDocuments(request, leaving.documentPaths)).toEqual([]);
});
