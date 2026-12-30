import { expect, test, type Page } from '@playwright/test';
import { feedTestIds } from '../../../src/components/feed/feedTestIds';
import { blockingTestIds } from '../../../src/components/profile/blocking/blockingTestIds';
import { profileViewTestIds } from '../../../src/components/profile/view/profileViewTestIds';
import { testIds } from '../../../src/constants/testIds';
import { collectConsoleErrors } from '../support/consoleErrors';
import { FIRESTORE_LISTEN_REQUESTS, refuseFirestoreWrites } from '../support/firestoreConnection';
import { signIn } from '../support/signIn';
import { doesDocumentExist, writeDocuments } from '../support/storedDocuments';
import {
  getBlockPath,
  getFollowPath,
  type TestStep,
  toBlockDocument,
  toFollowDocument,
  toSavedStepDocument,
} from '../support/testDocuments';
import { createTestPerson, deleteTestPeople, type TestPerson } from '../support/testPeople';
import { hasWatchedElementAppeared, watchForElement } from '../support/watchedElement';
import { getPersonLink } from './helpers/followListPage';
import { createTestStep } from './helpers/testSteps';

let me: TestPerson;
let emma: TestPerson;
let emmasStep: TestStep;

test.beforeEach(async () => {
  const oneEach = { followersCount: 1, followingCount: 1 };
  me = await createTestPerson('Robin Vale', oneEach);
  emma = await createTestPerson('Emma Chen', oneEach);
  emmasStep = await createTestStep(emma);
  await writeDocuments([
    toFollowDocument(me.userId, emma.userId),
    toFollowDocument(emma.userId, me.userId),
  ]);
});

test.afterEach(async () => {
  await deleteTestPeople([me, emma]);
});

const openProfile = async (page: Page, person: TestPerson) => {
  await page.goto(`/user/${person.userId}`);
  await expect(page.getByTestId(testIds.profile.header)).toBeVisible();
};

const askToBlockFromHeader = async (page: Page) => {
  await page.getByTestId(blockingTestIds.menuButton).click();
  await page.getByTestId(blockingTestIds.menuBlockButton).click();
  await expect(page.getByTestId(feedTestIds.blockPersonDialog)).toBeVisible();
};

const confirm = (page: Page) => page.getByTestId(testIds.common.confirmButton).click();

const expectBlockedProfile = async (page: Page) => {
  await expect(page.getByTestId(blockingTestIds.blockedProfile)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'You blocked Emma Chen' })).toBeVisible();
  await expect(page.getByTestId(blockingTestIds.menuButton)).toHaveCount(0);
  await expect(page.getByTestId(testIds.profile.header)).toHaveCount(0);
  await expect(page.getByText(emmasStep.content)).toHaveCount(0);
};

test('blocking from the profile ends both follows and lasts, until I unblock', async ({ page }) => {
  const consoleErrors = collectConsoleErrors(page);
  await signIn(page, me);
  await openProfile(page, emma);
  await expect(page.getByText(emmasStep.content)).toBeVisible();
  await expect(page.getByTestId(blockingTestIds.menuButton)).toHaveAccessibleName(
    'Options for Emma Chen',
  );

  await page.getByTestId(blockingTestIds.menuButton).click();
  await page.getByTestId(blockingTestIds.menuCancelButton).click();
  await expect(page.getByTestId(blockingTestIds.menu)).toHaveCount(0);

  await askToBlockFromHeader(page);
  await expect(page.getByText('Block Emma Chen?')).toBeVisible();
  await page.getByTestId(testIds.common.cancelButton).click();
  await expect(page.getByTestId(feedTestIds.blockPersonDialog)).toHaveCount(0);
  await expect(page.getByTestId(testIds.profile.header)).toBeVisible();
  expect(await doesDocumentExist(getBlockPath(me.userId, emma.userId))).toBe(false);

  await askToBlockFromHeader(page);
  await confirm(page);
  await expectBlockedProfile(page);
  await expect(page.getByTestId(feedTestIds.blockPersonDialog)).toHaveCount(0);
  await expect(page.getByTestId(testIds.common.toast)).toHaveCount(0);
  expect(await doesDocumentExist(getBlockPath(me.userId, emma.userId))).toBe(true);
  expect(await doesDocumentExist(getFollowPath(me.userId, emma.userId))).toBe(false);
  expect(await doesDocumentExist(getFollowPath(emma.userId, me.userId))).toBe(false);

  await watchForElement(page, testIds.profile.header);
  await page.reload();
  await expectBlockedProfile(page);
  expect(await hasWatchedElementAppeared(page)).toBe(false);

  await page.getByTestId(blockingTestIds.blockedProfileUnblockButton).click();
  await expect(page.getByText(emmasStep.content)).toBeVisible();
  expect(await hasWatchedElementAppeared(page)).toBe(true);
  await expect(page.getByTestId(testIds.profile.followButton)).toHaveText('Follow');
  await expect(page.getByTestId(testIds.profile.followersCount)).toHaveText('0Followers');
  await expect(page.getByTestId(testIds.profile.followingCount)).toHaveText('0Following');
  expect(await doesDocumentExist(getBlockPath(me.userId, emma.userId))).toBe(false);
  expect(await doesDocumentExist(getFollowPath(me.userId, emma.userId))).toBe(false);

  await page.reload();
  await expect(page.getByText(emmasStep.content)).toBeVisible();
  expect(consoleErrors).toEqual([]);
});

test('the step menu on a profile blocks its author', async ({ page }) => {
  await signIn(page, me);
  await openProfile(page, emma);

  await page.getByTestId(testIds.timeline.moreButton(emmasStep.stepId)).click();
  await expect(page.getByTestId(feedTestIds.stepMenu.reportButton)).toBeVisible();
  await expect(page.getByTestId(feedTestIds.stepMenu.deleteButton)).toHaveCount(0);
  await page.getByTestId(feedTestIds.stepMenu.blockButton).click();
  await confirm(page);

  await expectBlockedProfile(page);
  await expect(page.getByTestId(feedTestIds.blockPersonDialog)).toHaveCount(0);
  expect(await doesDocumentExist(getBlockPath(me.userId, emma.userId))).toBe(true);
});

test('blocking from step detail leads back to a profile that is already blocked', async ({
  page,
}) => {
  await signIn(page, me);
  await openProfile(page, emma);
  await page.getByText(emmasStep.content).click();
  await page.getByTestId(feedTestIds.stepDetail.moreButton).click();
  await page.getByTestId(feedTestIds.stepMenu.blockButton).click();
  // The profile must not wait for the server to hide the person.
  await expect(page.getByTestId(feedTestIds.blockPersonDialog)).toBeVisible();
  await page.route(FIRESTORE_LISTEN_REQUESTS, (route) => route.abort());
  await confirm(page);

  await expect(page).toHaveURL(new RegExp(`/user/${emma.userId}$`));
  await expectBlockedProfile(page);
});

test('blocking from a saved step takes the step out of my own lists', async ({ page }) => {
  await writeDocuments([toSavedStepDocument(me.userId, emmasStep.stepId)]);
  await signIn(page, me);
  await page.getByTestId(testIds.navigation.profileTab).click();
  await page.getByTestId(profileViewTestIds.saved).click();
  const row = page.getByTestId(profileViewTestIds.stepRow(emmasStep.stepId));
  await expect(row).toBeVisible();

  await row.getByTestId(testIds.feed.moreButton(emmasStep.stepId)).click();
  await page.getByTestId(feedTestIds.stepMenu.blockButton).click();
  await confirm(page);

  await expect(row).toHaveCount(0);
  await expect(page.getByTestId(testIds.common.toast)).toContainText('You blocked Emma Chen');
  await expect(page.getByTestId(testIds.profile.followersCount)).toHaveText('0Followers');
  await expect(page.getByTestId(testIds.profile.followingCount)).toHaveText('0Following');
});

test('someone who was blocked sees the same as for a profile that is gone', async ({ page }) => {
  await writeDocuments([toBlockDocument(emma.userId, me.userId)]);
  await signIn(page, me);

  await page.goto('/user/nobody-has-this-id');
  const notFound = page.getByTestId(profileViewTestIds.notFound);
  const header = page.getByTestId(profileViewTestIds.header);
  await expect(notFound).toBeVisible();
  const missingProfileTexts = [await header.innerText(), await notFound.innerText()];

  await watchForElement(page, testIds.profile.header);
  await page.goto(`/user/${emma.userId}`);
  await expect(notFound).toBeVisible();
  expect([await header.innerText(), await notFound.innerText()]).toEqual(missingProfileTexts);
  await expect(page.getByTestId(blockingTestIds.menuButton)).toHaveCount(0);
  expect(await hasWatchedElementAppeared(page)).toBe(false);

  await page.goto(`/follow-list/${emma.userId}?tab=followers`);
  await expect(page.getByText('This profile isn’t available')).toBeVisible();
  await expect(page.getByText(emma.username)).toHaveCount(0);
});

test('a follow list behind the profile loses the blocked person', async ({ page }) => {
  await signIn(page, me);
  await page.goto(`/follow-list/${me.userId}?tab=followers`);
  await getPersonLink(page, emma.userId).click();
  await expect(page.getByTestId(testIds.profile.followButton)).toHaveText('Following');

  await askToBlockFromHeader(page);
  await confirm(page);
  await expectBlockedProfile(page);
  await page.getByTestId(`${profileViewTestIds.header}-back-button`).click();

  await expect(page.getByText('Followers 0')).toBeVisible();
  await expect(page.getByText('Following 0')).toBeVisible();
  await expect(getPersonLink(page, emma.userId)).toHaveCount(0);
});

test('a refused block or unblock says so and changes nothing', async ({ page }) => {
  await signIn(page, me);
  await openProfile(page, emma);
  const acceptSaves = await refuseFirestoreWrites(page);

  await askToBlockFromHeader(page);
  await confirm(page);
  await expect(page.getByTestId(testIds.common.toast)).toContainText('Couldn’t block Emma Chen');
  await expect(page.getByTestId(feedTestIds.blockPersonDialog)).toHaveCount(0);
  await expect(page.getByText(emmasStep.content)).toBeVisible();
  await expect(page.getByTestId(testIds.profile.followButton)).toHaveText('Following');
  expect(await doesDocumentExist(getBlockPath(me.userId, emma.userId))).toBe(false);

  await acceptSaves();
  await askToBlockFromHeader(page);
  await confirm(page);
  await expectBlockedProfile(page);

  await refuseFirestoreWrites(page);
  const unblockButton = page.getByTestId(blockingTestIds.blockedProfileUnblockButton);
  await unblockButton.click();
  await expect(page.getByTestId(testIds.common.toast)).toContainText('Couldn’t unblock Emma Chen');
  await expect(unblockButton).toBeEnabled();
  await expectBlockedProfile(page);
  expect(await doesDocumentExist(getBlockPath(me.userId, emma.userId))).toBe(true);
});
