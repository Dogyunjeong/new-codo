import { expect, test } from '@playwright/test';
import { testIds } from '../../../src/constants/testIds';
import { collectConsoleErrors } from '../helpers/consoleErrors';
import { submitSignUpForm } from './helpers/authForms';
import { findAccountsByEmail } from './helpers/emulatorAccounts';
import { findProfilesByDisplayName } from './helpers/emulatorProfiles';
import { waitForLateErrors } from './helpers/lateErrors';
import { registerTestPerson } from './helpers/registeredPerson';
import { createTestPerson } from './helpers/testPerson';

const EMAIL_IN_USE_MESSAGE = 'This email already has an account.';

test('sign up creates one account and one profile without a public email', async ({
  page,
  request,
}) => {
  const person = createTestPerson();
  // A refused Firestore write, such as a 409, also shows up here.
  const consoleErrors = collectConsoleErrors(page);

  await page.goto('/auth/signup');
  await submitSignUpForm(page, person);
  await expect(page.getByTestId(testIds.navigation.homeTab)).toBeVisible();
  // Late writes can still fail or add something after Home shows.
  await waitForLateErrors(page);

  const accounts = await findAccountsByEmail(request, person.email);
  const profiles = await findProfilesByDisplayName(request, person.displayName);

  expect(accounts).toHaveLength(1);
  expect(accounts[0].displayName).toBe(person.displayName);
  expect(profiles).toHaveLength(1);
  expect(profiles[0].name.endsWith(`/users/${accounts[0].localId}`)).toBe(true);
  expect(profiles[0].fields).not.toHaveProperty('email');
  expect(JSON.stringify(profiles[0].fields)).not.toContain(person.email);
  expect(consoleErrors).toEqual([]);
});

test('the name typed at sign up is still there after a reload', async ({ page }) => {
  const person = createTestPerson();

  await page.goto('/auth/signup');
  await submitSignUpForm(page, person);
  await page.getByTestId(testIds.navigation.profileTab).click();
  await expect(page.getByText(person.displayName, { exact: true })).toBeVisible();

  await page.reload();
  await page.getByTestId(testIds.navigation.profileTab).click();

  await expect(page.getByText(person.displayName, { exact: true })).toBeVisible();
});

test('an email that is in use is refused next to the field', async ({ page, request }) => {
  const registeredPerson = await registerTestPerson(request);
  const newPerson = { ...createTestPerson(), email: registeredPerson.email };

  await page.goto('/auth/signup');
  await submitSignUpForm(page, newPerson);

  await expect(page.getByTestId(`${testIds.auth.emailInput}-error`)).toContainText(
    EMAIL_IN_USE_MESSAGE,
  );
  await expect(page.getByTestId(testIds.auth.nameInput)).toHaveValue(newPerson.displayName);
  expect(await findAccountsByEmail(request, registeredPerson.email)).toHaveLength(1);
  expect(await findProfilesByDisplayName(request, newPerson.displayName)).toEqual([]);
});
