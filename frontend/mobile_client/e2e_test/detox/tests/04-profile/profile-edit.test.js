/* global beforeAll, beforeEach, describe, it */
const { by, element, expect, waitFor } = require('detox');
const {
  editProfileTestIds,
} = require('../../../../src/components/profile/edit/editProfileTestIds');
const { testIds } = require('../../../../src/constants/testIds');
const { editProfile } = require('../../../../src/i18n/locales/en/profile/editProfile');
const { launchAsJamie } = require('../../helpers/signIn');

const discardChanges = async () => {
  await element(by.id(editProfileTestIds.closeButton)).tap();
  await element(by.id(testIds.common.confirmButton)).tap();
};

describe('Edit Profile', () => {
  beforeAll(launchAsJamie);

  beforeEach(async () => {
    await element(by.id(testIds.navigation.profileTab)).tap();
    await element(by.id(testIds.profile.editButton)).tap();
  });

  it('shows the fields', async () => {
    await expect(element(by.id(editProfileTestIds.changePhotoButton))).toBeVisible();
    await expect(element(by.id(editProfileTestIds.nameInput))).toBeVisible();
    await expect(element(by.id(editProfileTestIds.usernameInput))).toBeVisible();
    await expect(element(by.id(editProfileTestIds.bioInput))).toExist();

    await element(by.id(editProfileTestIds.closeButton)).tap();
  });

  it('asks for a name', async () => {
    await element(by.id(editProfileTestIds.nameInput)).clearText();
    await element(by.id(editProfileTestIds.saveButton)).tap();
    await expect(element(by.text(editProfile.name.missing))).toBeVisible();

    await discardChanges();
  });

  it('leaves the profile as it was when the changes are discarded', async () => {
    await element(by.id(editProfileTestIds.nameInput)).replaceText('Temporary Name');
    await discardChanges();

    await expect(element(by.id(testIds.profile.editButton))).toBeVisible();
    await expect(element(by.text('Temporary Name'))).not.toBeVisible();
  });

  it('shows a new bio on the profile', async () => {
    const bio = `Trying new things since ${Date.now()}`;

    await element(by.id(editProfileTestIds.bioInput)).replaceText(bio);
    await element(by.id(editProfileTestIds.saveButton)).tap();

    await waitFor(element(by.text(bio)))
      .toBeVisible()
      .withTimeout(10000);
  });
});
