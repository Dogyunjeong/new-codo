const { by, device, element, waitFor } = require('detox');
const { testIds } = require('../../../src/constants/testIds');

/** From the test data: scripts/firestore/seed/data/people.mjs */
const JAMIE = { email: 'jamie@example.com', password: 'password123' };

const launchSignedOut = async () => {
  // The iOS keychain keeps the session when the app is deleted.
  await device.clearKeychain();
  await device.launchApp({ newInstance: true, delete: true });
};

const signIn = async ({ email, password }) => {
  await element(by.id(testIds.auth.emailInput)).typeText(email);
  await element(by.id(testIds.auth.passwordInput)).typeText(password);
  // The keyboard can cover the Log In button.
  await element(by.id(testIds.auth.passwordInput)).tapReturnKey();
};

const launchAsJamie = async () => {
  await launchSignedOut();
  await signIn(JAMIE);
  await waitFor(element(by.id(testIds.feed.feedList)))
    .toBeVisible()
    .withTimeout(10000);
};

module.exports = { JAMIE, launchAsJamie, launchSignedOut, signIn };
