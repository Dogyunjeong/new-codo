import { expect, test } from '@playwright/test';
import { authTestIds } from '../../../src/components/auth/authTestIds';
import { requestResetLink } from './helpers/authForms';
import { registerTestPerson } from './helpers/registeredPerson';
import { countPasswordResetEmails } from './helpers/resetCodes';
import { createTestPerson } from './helpers/testPerson';

const describeSentNotice = (email: string): string =>
  `If ${email} has an account, a reset link is on its way. It can take a few minutes, and it may land in spam.`;

test('a reset request for a known email sends one link', async ({ page, request }) => {
  const { email } = await registerTestPerson(request);

  await page.goto('/auth/forgot-password');
  await requestResetLink(page, email);

  await expect(page.getByTestId(authTestIds.resetLinkSentNotice)).toContainText(
    describeSentNotice(email),
  );
  expect(await countPasswordResetEmails(request, email)).toBe(1);
});

test('a reset request for an unknown email gets the same answer', async ({ page, request }) => {
  const { email } = createTestPerson();

  await page.goto('/auth/forgot-password');
  await requestResetLink(page, email);

  await expect(page.getByTestId(authTestIds.resetLinkSentNotice)).toContainText(
    describeSentNotice(email),
  );
  expect(await countPasswordResetEmails(request, email)).toBe(0);
});
