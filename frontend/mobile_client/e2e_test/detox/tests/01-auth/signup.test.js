/* global beforeEach, describe, it */
const { by, element, expect, waitFor } = require('detox');
const { authTestIds } = require('../../../../src/components/auth/authTestIds');
const { testIds } = require('../../../../src/constants/testIds');
const { auth } = require('../../../../src/i18n/locales/en/auth');
const { JAMIE, launchSignedOut } = require('../../helpers/signIn');

const fillIn = async ({ name, username, email, password }) => {
  await element(by.id(testIds.auth.nameInput)).typeText(name);
  await element(by.id(authTestIds.usernameInput)).typeText(username);
  await element(by.id(testIds.auth.emailInput)).typeText(email);
  await element(by.id(testIds.auth.passwordInput)).typeText(password);
  // The keyboard can cover the Sign Up button.
  await element(by.id(testIds.auth.passwordInput)).tapReturnKey();
};

/** Every run needs a new username and email. */
const createNewPerson = () => {
  const createdAt = Date.now();

  return {
    name: 'New Person',
    username: `new_${createdAt}`,
    email: `new-${createdAt}@example.com`,
    password: 'password123',
  };
};

describe('Sign up', () => {
  beforeEach(async () => {
    await launchSignedOut();
    await element(by.id(authTestIds.signUpLink)).tap();
  });

  it('shows the fields', async () => {
    await expect(element(by.id(testIds.auth.nameInput))).toBeVisible();
    await expect(element(by.id(authTestIds.usernameInput))).toBeVisible();
    await expect(element(by.id(testIds.auth.emailInput))).toBeVisible();
    await expect(element(by.id(testIds.auth.passwordInput))).toBeVisible();
    await expect(element(by.id(testIds.auth.signupButton))).toBeVisible();
  });

  it('refuses a short password', async () => {
    await fillIn({ ...createNewPerson(), password: '123' });

    await expect(element(by.text(auth.fieldErrors.passwordTooShort))).toBeVisible();
  });

  it('refuses an email that has an account', async () => {
    await fillIn({ ...createNewPerson(), email: JAMIE.email });

    await waitFor(element(by.text(auth.fieldErrors.emailInUse)))
      .toBeVisible()
      .withTimeout(10000);
  });

  it('opens Home for a new person', async () => {
    await fillIn(createNewPerson());

    await waitFor(element(by.id(testIds.feed.feedList)))
      .toBeVisible()
      .withTimeout(10000);
  });

  it('goes back to login', async () => {
    await element(by.id(authTestIds.logInLink)).tap();

    await expect(element(by.id(testIds.auth.loginButton))).toBeVisible();
  });
});
