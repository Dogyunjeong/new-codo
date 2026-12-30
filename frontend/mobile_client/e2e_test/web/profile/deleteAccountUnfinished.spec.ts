import { expect, test } from '@playwright/test';
import { deleteAccountTestIds } from '../../../src/components/profile/deleteAccount/deleteAccountTestIds';
import { testIds } from '../../../src/constants/testIds';
import { submitLogInForm } from '../auth/helpers/authForms';
import { findAccountsByEmail } from '../support/accounts';
import { cutFirestoreOff } from '../support/firestoreConnection';
import { signIn } from '../support/signIn';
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
} from './helpers/deleteAccountPage';
import {
  createLeavingPerson,
  findExistingDocuments,
  type LeavingPerson,
  markDeletionAsStarted,
  removeLeavingPerson,
} from './helpers/leavingPeople';

let leaving: LeavingPerson;

test.beforeEach(async () => {
  leaving = await createLeavingPerson();
});

test.afterEach(async () => {
  await removeLeavingPerson(leaving);
});

test('a login that could not be deleted leaves only finishing, also after a reload', async ({
  page,
}) => {
  const { person } = leaving;
  await signIn(page, person);
  await openDeleteAccount(page);
  await refuseAuthRequests(page, DELETE_LOGIN_REQUESTS, 'CREDENTIAL_TOO_OLD_LOGIN_AGAIN');
  await enterPassword(page, person.password);
  await pressDelete(page);

  await expect(getMessage(page)).toContainText(
    'Your content is gone, but your login isn’t deleted yet.',
  );
  await expectOnlyFinishing(page);
  expect(await findAccountsByEmail(person.email)).toHaveLength(1);
  // Only the mark is back, so other devices know it too.
  expect(await findExistingDocuments(leaving.documentPaths)).toEqual([
    `users/${leaving.person.userId}/private/account`,
  ]);

  await page.reload();
  await expectOnlyFinishing(page);
  await page.goto('/settings');
  await expectOnlyFinishing(page);

  await page.unroute(DELETE_LOGIN_REQUESTS);
  await enterPassword(page, person.password);
  await pressDelete(page);
  await expectAccountDeleted(page);
  expect(await findAccountsByEmail(person.email)).toEqual([]);
  expect(await findExistingDocuments(leaving.documentPaths)).toEqual([]);
});

test('a connection lost while deleting is explained, and a reload without it stays on the screen', async ({
  page,
}) => {
  const { person } = leaving;
  await signIn(page, person);
  await openDeleteAccount(page);
  await enterPassword(page, person.password);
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
  expect(await findExistingDocuments(leaving.documentPaths)).toEqual(leaving.documentPaths);
  await page.goto('/');
  await expect(page.getByTestId(testIds.navigation.homeTab)).toBeVisible();
});

test('logging in to an account that another device began to delete only offers to finish', async ({
  page,
}) => {
  const { person } = leaving;
  await markDeletionAsStarted(leaving.person);
  await page.goto('/auth/login');
  await submitLogInForm(page, person);
  await expectOnlyFinishing(page);

  await page.getByTestId(deleteAccountTestIds.logOutButton).click();
  await expect(page.getByTestId(testIds.auth.loginButton)).toBeVisible();

  await submitLogInForm(page, person);
  await expectOnlyFinishing(page);
  await enterPassword(page, person.password);
  await pressDelete(page);
  await expectAccountDeleted(page);
  expect(await findExistingDocuments(leaving.documentPaths)).toEqual([]);
});
