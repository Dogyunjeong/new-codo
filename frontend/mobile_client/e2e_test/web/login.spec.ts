import { expect, test } from '@playwright/test';
import { testIds } from '../../src/constants/testIds';
import { collectConsoleErrors } from './helpers/consoleErrors';

const COLOR_SCHEMES = ['light', 'dark'] as const;

COLOR_SCHEMES.forEach((colorScheme) => {
  test.describe(`login screen in ${colorScheme} mode`, () => {
    test.use({ colorScheme });

    test('opens with its fields and no errors', async ({ page }) => {
      const consoleErrors = collectConsoleErrors(page);

      await page.goto('/auth/login');

      await expect(page.getByTestId(testIds.auth.emailInput)).toBeVisible();
      await expect(page.getByTestId(testIds.auth.passwordInput)).toBeVisible();
      await expect(page.getByTestId(testIds.auth.loginButton)).toBeVisible();
      // Late requests and effects can still fail after the fields show.
      await page.waitForLoadState('networkidle');
      expect(consoleErrors).toEqual([]);
    });
  });
});
