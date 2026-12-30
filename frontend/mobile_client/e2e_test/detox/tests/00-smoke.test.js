/* global beforeAll, describe, it */
const { by, element, expect } = require('detox');
const { testIds } = require('../../../src/constants/testIds');
const { launchAsJamie } = require('../helpers/signIn');

describe('Smoke test', () => {
  beforeAll(launchAsJamie);

  it('shows Home and every button of the tab bar after signing in', async () => {
    await expect(element(by.id(testIds.feed.feedList))).toBeVisible();
    await expect(element(by.id(testIds.navigation.homeTab))).toBeVisible();
    await expect(element(by.id(testIds.navigation.discoverTab))).toBeVisible();
    await expect(element(by.id(testIds.navigation.createTab))).toBeVisible();
    await expect(element(by.id(testIds.navigation.journeyTab))).toBeVisible();
    await expect(element(by.id(testIds.navigation.profileTab))).toBeVisible();
  });
});
