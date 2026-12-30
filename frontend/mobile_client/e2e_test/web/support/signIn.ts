import { expect, type Page } from '@playwright/test';
import { testIds } from '../../../src/constants/testIds';
import { seededPeople } from './seededPeople';

export interface SignInCredentials {
  email: string;
  password: string;
}

/**
 * Signs in through the login screen and waits for the Home tab, which only a
 * signed-in user sees. Needs the Firebase emulators with the user in them.
 */
export const signIn = async (
  page: Page,
  { email, password }: SignInCredentials = seededPeople.jamie,
): Promise<void> => {
  await page.goto('/auth/login');
  await page.getByTestId(testIds.auth.emailInput).fill(email);
  await page.getByTestId(testIds.auth.passwordInput).fill(password);
  await page.getByTestId(testIds.auth.loginButton).click();
  await expect(page.getByTestId(testIds.navigation.homeTab)).toBeVisible();
};
