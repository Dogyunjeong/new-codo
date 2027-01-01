import { expect, test } from '@playwright/test';
import { authTestIds } from '../../../src/components/auth/authTestIds';
import { createPersonDetails, createTestPerson } from '../support/testPeople';
import { requestResetLink } from './helpers/authForms';
import { countPasswordResetEmails } from './helpers/resetCodes';

const describeSentNotice = (email: string): string =>
  `If ${email} has an account, a reset link is on its way. It can take a few minutes, and it may land in spam.`;

test('a reset request for a known email sends one link', async ({ page }) => {
  const { email } = await createTestPerson();

  await page.goto('/auth/forgot-password');
  await requestResetLink(page, email);

  await expect(page.getByTestId(authTestIds.resetLinkSentNotice)).toContainText(
    describeSentNotice(email),
  );
  expect(await countPasswordResetEmails(email)).toBe(1);
});

test('a reset request for an unknown email gets the same answer', async ({ page }) => {
  const { email } = createPersonDetails();

  await page.goto('/auth/forgot-password');
  await requestResetLink(page, email);

  await expect(page.getByTestId(authTestIds.resetLinkSentNotice)).toContainText(
    describeSentNotice(email),
  );
  expect(await countPasswordResetEmails(email)).toBe(0);
});
