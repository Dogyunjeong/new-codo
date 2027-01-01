/* global beforeAll, describe, it */
const { by, element, expect, waitFor } = require('detox');
const { settingsTestIds } = require('../../../../src/components/profile/settings/settingsTestIds');
const { testIds } = require('../../../../src/constants/testIds');
const { launchAsJamie } = require('../../helpers/signIn');

describe('Settings', () => {
  beforeAll(async () => {
    await launchAsJamie();
    await element(by.id(testIds.navigation.profileTab)).tap();
    await element(by.id(testIds.profile.settingsButton)).tap();
  });

  it('shows the rows', async () => {
    await expect(element(by.id(settingsTestIds.editProfileRow))).toBeVisible();
    await expect(element(by.id(settingsTestIds.blockedPeopleRow))).toBeVisible();
    await expect(element(by.id(settingsTestIds.logOutRow))).toExist();
    await expect(element(by.id(settingsTestIds.deleteAccountRow))).toExist();
  });

  it('logs out', async () => {
    await element(by.id(settingsTestIds.logOutRow)).tap();
    await element(by.id(testIds.common.confirmButton)).tap();

    await waitFor(element(by.id(testIds.auth.loginButton)))
      .toBeVisible()
      .withTimeout(10000);
  });
});
