import { expect, test } from '@playwright/test';
import { testIds } from '../../../src/constants/testIds';
import { collectConsoleErrors } from '../support/consoleErrors';
import { createPersonDetails, createTestPerson } from '../support/testPeople';
import { submitLogInForm } from './helpers/authForms';
import { waitForLateErrors } from './helpers/lateErrors';

const WRONG_CREDENTIALS_MESSAGE = 'Wrong email or password. Check both and try again.';

test('a registered person logs in and lands on Home without errors', async ({ page }) => {
  const person = await createTestPerson();
  const consoleErrors = collectConsoleErrors(page);

  await page.goto('/auth/login');
  await submitLogInForm(page, person);

  await expect(page.getByTestId(testIds.navigation.homeTab)).toBeVisible();
  await waitForLateErrors(page);
  expect(consoleErrors).toEqual([]);
});

test('a wrong password shows a message and keeps the email', async ({ page }) => {
  const person = await createTestPerson();

  await page.goto('/auth/login');
  await submitLogInForm(page, { email: person.email, password: 'not-the-password' });

  await expect(page.getByTestId(testIds.auth.errorMessage)).toContainText(
    WRONG_CREDENTIALS_MESSAGE,
  );
  await expect(page.getByTestId(testIds.auth.emailInput)).toHaveValue(person.email);
  await expect(page.getByTestId(testIds.navigation.homeTab)).toHaveCount(0);
});

test('an unknown email gets the same message as a wrong password', async ({ page }) => {
  await page.goto('/auth/login');
  await submitLogInForm(page, createPersonDetails());

  await expect(page.getByTestId(testIds.auth.errorMessage)).toContainText(
    WRONG_CREDENTIALS_MESSAGE,
  );
});
