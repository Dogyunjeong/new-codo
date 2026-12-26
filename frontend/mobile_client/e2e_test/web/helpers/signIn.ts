import { expect, type Page } from '@playwright/test';
import { testIds } from '../../../src/constants/testIds';

export interface SignInCredentials {
  email: string;
  password: string;
}

/** The user that scripts/firestore/seed.mjs creates in the Firebase emulators. */
export const SEEDED_USER_CREDENTIALS: SignInCredentials = {
  email: 'jamie@example.com',
  password: 'password123',
};

/**
 * Signs in through the login screen and waits for the Home tab, which only a
 * signed-in user sees. Needs the Firebase emulators with the user in them.
 */
export const signIn = async (
  page: Page,
  credentials: SignInCredentials = SEEDED_USER_CREDENTIALS,
): Promise<void> => {
  await page.goto('/auth/login');
  await page.getByTestId(testIds.auth.emailInput).fill(credentials.email);
  await page.getByTestId(testIds.auth.passwordInput).fill(credentials.password);
  await page.getByTestId(testIds.auth.loginButton).click();
  await expect(page.getByTestId(testIds.navigation.homeTab)).toBeVisible();
};
