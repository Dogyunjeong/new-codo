import { expect, test } from '@playwright/test';
import { testIds } from '../../../src/constants/testIds';
import { requestResetLink, submitLogInForm, submitSignUpForm } from './helpers/authForms';
import { createTestPerson } from './helpers/testPerson';

test('logging in without a connection says so', async ({ page, context }) => {
  await page.goto('/auth/login');
  await page.waitForLoadState('networkidle');
  await context.setOffline(true);
  await submitLogInForm(page, createTestPerson());

  await expect(page.getByTestId(testIds.auth.errorMessage)).toContainText(
    "You're offline. Connect to the internet to log in.",
  );
});

test('signing up without a connection says so and keeps the form', async ({ page, context }) => {
  const person = createTestPerson();

  await page.goto('/auth/signup');
  await page.waitForLoadState('networkidle');
  await context.setOffline(true);
  await submitSignUpForm(page, person);

  await expect(page.getByTestId(testIds.auth.errorMessage)).toContainText(
    "You're offline. Connect to the internet to sign up.",
  );
  await expect(page.getByTestId(testIds.auth.emailInput)).toHaveValue(person.email);
});

test('asking for a reset link without a connection says so', async ({ page, context }) => {
  const { email } = createTestPerson();

  await page.goto('/auth/forgot-password');
  await page.waitForLoadState('networkidle');
  await context.setOffline(true);
  await requestResetLink(page, email);

  await expect(page.getByTestId(testIds.auth.errorMessage)).toContainText(
    "Couldn't send the link. Check your connection and try again.",
  );
  await expect(page.getByTestId(testIds.auth.emailInput)).toHaveValue(email);
});
