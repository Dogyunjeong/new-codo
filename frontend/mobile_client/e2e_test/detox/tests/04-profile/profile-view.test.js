/* global beforeAll, beforeEach, describe, it */
const { by, element, expect, waitFor } = require('detox');
const { followTestIds } = require('../../../../src/components/profile/follow/followTestIds');
const { testIds } = require('../../../../src/constants/testIds');
const { launchAsJamie } = require('../../helpers/signIn');

describe('Own profile', () => {
  beforeAll(launchAsJamie);

  beforeEach(async () => {
    await element(by.id(testIds.navigation.profileTab)).tap();
  });

  it('shows the person, the counts and the tabs', async () => {
    await expect(element(by.id(testIds.profile.avatar))).toBeVisible();
    await expect(element(by.id(testIds.profile.username))).toBeVisible();
    await expect(element(by.id(testIds.profile.bio))).toBeVisible();
    await expect(element(by.id(testIds.profile.postsCount))).toBeVisible();
    await expect(element(by.id(testIds.profile.followersCount))).toBeVisible();
    await expect(element(by.id(testIds.profile.followingCount))).toBeVisible();
    await expect(element(by.id(testIds.profile.tabSelector))).toExist();
  });

  it('shows Edit and Settings', async () => {
    await expect(element(by.id(testIds.profile.editButton))).toBeVisible();
    await expect(element(by.id(testIds.profile.settingsButton))).toBeVisible();
  });

  it('opens the followers', async () => {
    await element(by.id(testIds.profile.followersCount)).tap();

    await waitFor(element(by.id(followTestIds.list)))
      .toBeVisible()
      .withTimeout(10000);
  });
});
