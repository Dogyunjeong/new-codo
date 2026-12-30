/* global beforeAll, describe, it */
const { by, element, expect } = require('detox');
const { createTestIds } = require('../../../../src/components/create/createTestIds');
const { testIds } = require('../../../../src/constants/testIds');
const { launchAsJamie } = require('../../helpers/signIn');

describe('Home', () => {
  beforeAll(launchAsJamie);

  it('shows the share bar and the filters', async () => {
    await expect(element(by.id(testIds.feed.storyBar))).toBeVisible();
    await expect(element(by.id(testIds.feed.tabBar))).toBeVisible();
    await expect(element(by.id(testIds.feed.tab('for-you')))).toBeVisible();
    await expect(element(by.id(testIds.feed.tab('following')))).toBeVisible();
    await expect(element(by.id(testIds.feed.tab('career')))).toExist();
    await expect(element(by.id(testIds.feed.tab('healing')))).toExist();
  });

  it('shows a list for a category and for Following', async () => {
    await element(by.id(testIds.feed.tab('career'))).tap();
    await expect(element(by.id(testIds.feed.feedList))).toBeVisible();

    await element(by.id(testIds.feed.tab('following'))).tap();
    await expect(element(by.id(testIds.feed.feedList))).toBeVisible();
  });

  it('opens New Step from the share bar', async () => {
    await element(by.id(testIds.feed.addStepButton)).tap();
    await expect(element(by.id(createTestIds.contentInput))).toBeVisible();

    await element(by.id(createTestIds.closeButton)).tap();
    await expect(element(by.id(createTestIds.contentInput))).not.toBeVisible();
  });
});
