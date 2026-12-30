/* global beforeAll, beforeEach, describe, it */
const { by, element, expect } = require('detox');
const { createTestIds } = require('../../../../src/components/create/createTestIds');
const { testIds } = require('../../../../src/constants/testIds');
const { launchAsJamie } = require('../../helpers/signIn');

const discardStep = async () => {
  await element(by.id(createTestIds.closeButton)).tap();
  await element(by.id(createTestIds.discardButton)).tap();
};

describe('New Step', () => {
  beforeAll(launchAsJamie);

  beforeEach(async () => {
    await element(by.id(testIds.navigation.createTab)).tap();
  });

  it('shows the form', async () => {
    await expect(element(by.id(createTestIds.contentInput))).toBeVisible();
    await expect(element(by.id(createTestIds.cameraButton))).toExist();
    await expect(element(by.id(createTestIds.galleryButton))).toExist();
    await expect(element(by.id(createTestIds.shareButton))).toBeVisible();

    await element(by.id(createTestIds.closeButton)).tap();
  });

  it('keeps a draft', async () => {
    await element(by.id(createTestIds.contentInput)).typeText('Half a thought');
    await element(by.id(createTestIds.closeButton)).tap();
    await element(by.id(createTestIds.keepDraftButton)).tap();

    await element(by.id(testIds.navigation.createTab)).tap();
    await expect(element(by.id(createTestIds.contentInput))).toHaveText('Half a thought');

    await discardStep();
  });

  it('forgets a discarded step', async () => {
    await element(by.id(createTestIds.contentInput)).typeText('Never mind');
    await discardStep();

    await element(by.id(testIds.navigation.createTab)).tap();
    await expect(element(by.id(createTestIds.contentInput))).toHaveText('');
  });
});
