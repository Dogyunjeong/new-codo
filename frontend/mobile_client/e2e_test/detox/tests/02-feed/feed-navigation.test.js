const testIDs = require('../../helpers/testIds');
const actions = require('../../helpers/actions');

describe('Feed Navigation', () => {
  beforeAll(async () => {
    await device.reloadReactNative();
    await actions.login('test@example.com', 'password123');
  });

  beforeEach(async () => {
    // Ensure we're on the feed screen
    await actions.navigateToFeed();
  });

  it('should show feed tabs', async () => {
    await expect(element(by.id(testIDs.feed.tabBar))).toBeVisible();
    await expect(element(by.id(testIDs.feed.tab('following')))).toBeVisible();
    await expect(element(by.id(testIDs.feed.tab('career')))).toBeVisible();
    await expect(element(by.id(testIDs.feed.tab('healing')))).toBeVisible();
  });

  it('should switch between feed tabs', async () => {
    // Switch to a category
    await element(by.id(testIDs.feed.tab('career'))).tap();
    await expect(element(by.id(testIDs.feed.feedList))).toBeVisible();
    
    // Switch to another category
    await element(by.id(testIDs.feed.tab('healing'))).tap();
    await expect(element(by.id(testIDs.feed.feedList))).toBeVisible();
    
    // Switch back to following
    await element(by.id(testIDs.feed.tab('following'))).tap();
    await expect(element(by.text('Following'))).toBeVisible();
  });

  it('should show story bar', async () => {
    await expect(element(by.id(testIDs.feed.storyBar))).toBeVisible();
    await expect(element(by.id(testIDs.feed.addStepButton))).toBeVisible();
  });

  it('should open add step modal from story bar', async () => {
    await element(by.id(testIDs.feed.addStepButton)).tap();
    await expect(element(by.id(testIDs.post.textInput))).toBeVisible();
    
    // Close modal
    await element(by.id(testIDs.post.cancelButton)).tap();
  });
});
