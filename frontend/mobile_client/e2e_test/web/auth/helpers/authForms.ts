import type { Page } from '@playwright/test';
import { authTestIds } from '../../../../src/components/auth/authTestIds';
import { testIds } from '../../../../src/constants/testIds';
import type { SignInCredentials } from '../../support/signIn';
import type { PersonDetails } from '../../support/testPeople';

export const submitSignUpForm = async (
  page: Page,
  { displayName, username, email, password }: PersonDetails,
): Promise<void> => {
  await page.getByTestId(testIds.auth.nameInput).fill(displayName);
  await page.getByTestId(authTestIds.usernameInput).fill(username);
  await page.getByTestId(testIds.auth.emailInput).fill(email);
  await page.getByTestId(testIds.auth.passwordInput).fill(password);
  await page.getByTestId(testIds.auth.signupButton).click();
};

export const submitLogInForm = async (
  page: Page,
  { email, password }: SignInCredentials,
): Promise<void> => {
  await page.getByTestId(testIds.auth.emailInput).fill(email);
  await page.getByTestId(testIds.auth.passwordInput).fill(password);
  await page.getByTestId(testIds.auth.loginButton).click();
};

export const requestResetLink = async (page: Page, email: string): Promise<void> => {
  await page.getByTestId(testIds.auth.emailInput).fill(email);
  await page.getByTestId(authTestIds.sendResetLinkButton).click();
};
