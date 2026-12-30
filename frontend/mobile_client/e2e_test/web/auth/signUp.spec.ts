import { expect, test } from '@playwright/test';
import { testIds } from '../../../src/constants/testIds';
import { findAccountsByEmail } from '../support/accounts';
import { collectConsoleErrors } from '../support/consoleErrors';
import { createPersonDetails, createTestPerson } from '../support/testPeople';
import { findProfilesByDisplayName } from './helpers/storedProfiles';
import { submitSignUpForm } from './helpers/authForms';
import { waitForLateErrors } from './helpers/lateErrors';

const EMAIL_IN_USE_MESSAGE = 'This email already has an account.';

test('sign up creates one account and one profile without a public email', async ({ page }) => {
  const person = createPersonDetails();
  // A refused Firestore write, such as a 409, also shows up here.
  const consoleErrors = collectConsoleErrors(page);

  await page.goto('/auth/signup');
  await submitSignUpForm(page, person);
  await expect(page.getByTestId(testIds.navigation.homeTab)).toBeVisible();
  // Late writes can still fail or add something after Home shows.
  await waitForLateErrors(page);

  const accounts = await findAccountsByEmail(person.email);
  const profiles = await findProfilesByDisplayName(person.displayName);

  expect(accounts).toHaveLength(1);
  expect(accounts[0].displayName).toBe(person.displayName);
  expect(profiles).toHaveLength(1);
  expect(profiles[0].path).toBe(`users/${accounts[0].localId}`);
  expect(profiles[0].data).not.toHaveProperty('email');
  expect(JSON.stringify(profiles[0].data)).not.toContain(person.email);
  expect(consoleErrors).toEqual([]);
});

test('the name typed at sign up is still there after a reload', async ({ page }) => {
  const person = createPersonDetails();

  await page.goto('/auth/signup');
  await submitSignUpForm(page, person);
  await page.getByTestId(testIds.navigation.profileTab).click();
  await expect(page.getByText(person.displayName, { exact: true })).toBeVisible();

  await page.reload();
  await page.getByTestId(testIds.navigation.profileTab).click();

  await expect(page.getByText(person.displayName, { exact: true })).toBeVisible();
});

test('an email that is in use is refused next to the field', async ({ page }) => {
  const registeredPerson = await createTestPerson();
  const newPerson = { ...createPersonDetails(), email: registeredPerson.email };

  await page.goto('/auth/signup');
  await submitSignUpForm(page, newPerson);

  await expect(page.getByTestId(`${testIds.auth.emailInput}-error`)).toContainText(
    EMAIL_IN_USE_MESSAGE,
  );
  await expect(page.getByTestId(testIds.auth.nameInput)).toHaveValue(newPerson.displayName);
  expect(await findAccountsByEmail(registeredPerson.email)).toHaveLength(1);
  expect(await findProfilesByDisplayName(newPerson.displayName)).toEqual([]);
});
