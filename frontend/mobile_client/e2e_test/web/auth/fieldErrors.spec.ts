import { expect, test } from '@playwright/test';
import { authTestIds } from '../../../src/components/auth/authTestIds';
import { testIds } from '../../../src/constants/testIds';

const EMAIL_MESSAGE = 'Enter a full email address, like you@example.com.';

const FORMS = [
  {
    path: '/auth/login',
    submitButton: testIds.auth.loginButton,
    fieldErrors: [
      { field: testIds.auth.emailInput, message: EMAIL_MESSAGE },
      { field: testIds.auth.passwordInput, message: 'Enter your password.' },
    ],
  },
  {
    path: '/auth/signup',
    submitButton: testIds.auth.signupButton,
    fieldErrors: [
      { field: testIds.auth.nameInput, message: 'Enter your name.' },
      {
        field: authTestIds.usernameInput,
        message: 'Use 3 to 30 letters, numbers or underscores.',
      },
      { field: testIds.auth.emailInput, message: EMAIL_MESSAGE },
      { field: testIds.auth.passwordInput, message: 'Use at least 8 characters.' },
    ],
  },
  {
    path: '/auth/forgot-password',
    submitButton: authTestIds.sendResetLinkButton,
    fieldErrors: [{ field: testIds.auth.emailInput, message: EMAIL_MESSAGE }],
  },
];

FORMS.forEach(({ path, submitButton, fieldErrors }) => {
  test(`${path} explains every empty field and moves to the first`, async ({ page }) => {
    await page.goto(path);
    await page.getByTestId(submitButton).click();

    await Promise.all(
      fieldErrors.map(({ field, message }) =>
        expect(page.getByTestId(`${field}-error`)).toHaveText(message),
      ),
    );
    await expect(page.getByTestId(fieldErrors[0].field)).toBeFocused();
    await expect(page).toHaveURL(path);
  });
});

test('sign up checks a field as soon as the person leaves it', async ({ page }) => {
  await page.goto('/auth/signup');
  await page.getByTestId(testIds.auth.emailInput).fill('robin@example');
  await page.getByTestId(testIds.auth.passwordInput).fill('short');
  await page.getByTestId(testIds.auth.nameInput).focus();

  await expect(page.getByTestId(`${testIds.auth.emailInput}-error`)).toHaveText(EMAIL_MESSAGE);
  await expect(page.getByTestId(`${testIds.auth.passwordInput}-error`)).toHaveText(
    'Use at least 8 characters.',
  );
});
