/* global beforeEach, describe, it */
const { by, device, element, expect, waitFor } = require('detox');
const { authTestIds } = require('../../../../src/components/auth/authTestIds');
const { testIds } = require('../../../../src/constants/testIds');
const { auth } = require('../../../../src/i18n/locales/en/auth');
const { JAMIE, launchAsJamie, launchSignedOut, signIn } = require('../../helpers/signIn');

describe('Login', () => {
  beforeEach(launchSignedOut);

  it('shows the fields and the ways to sign in', async () => {
    await expect(element(by.id(testIds.auth.emailInput))).toBeVisible();
    await expect(element(by.id(testIds.auth.passwordInput))).toBeVisible();
    await expect(element(by.id(testIds.auth.forgotPasswordButton))).toBeVisible();
    await expect(element(by.id(testIds.auth.loginButton))).toBeVisible();
    await expect(element(by.id(testIds.auth.googleButton))).toBeVisible();
    await expect(element(by.id(authTestIds.signUpLink))).toBeVisible();
  });

  it('asks for the email and the password when both are empty', async () => {
    await element(by.id(testIds.auth.loginButton)).tap();

    await expect(element(by.text(auth.fieldErrors.emailInvalid))).toBeVisible();
    await expect(element(by.text(auth.fieldErrors.passwordMissing))).toBeVisible();
  });

  it('asks for a full email address', async () => {
    await signIn({ ...JAMIE, email: 'jamie' });

    await expect(element(by.text(auth.fieldErrors.emailInvalid))).toBeVisible();
  });

  it('refuses a wrong password', async () => {
    await signIn({ ...JAMIE, password: 'wrongpassword' });

    await waitFor(element(by.text(auth.messages.wrongCredentials)))
      .toBeVisible()
      .withTimeout(10000);
  });

  it('opens Forgot Password', async () => {
    await element(by.id(testIds.auth.forgotPasswordButton)).tap();

    await expect(element(by.id(authTestIds.sendResetLinkButton))).toBeVisible();
  });

  it('stays signed in after a restart', async () => {
    await launchAsJamie();
    await device.launchApp({ newInstance: true });

    await waitFor(element(by.id(testIds.feed.feedList)))
      .toBeVisible()
      .withTimeout(10000);
  });
});
