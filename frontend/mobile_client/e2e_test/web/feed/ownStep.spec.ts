import type { Page } from '@playwright/test';
import { feedTestIds } from '../../../src/components/feed/feedTestIds';
import { testIds } from '../../../src/constants/testIds';
import { feed as feedTexts } from '../../../src/i18n/locales/en/feed';
import { signIn } from '../helpers/signIn';
import { doesDocumentExist } from './support/emulatorAdmin';
import type { FeedData, TestPerson, TestStep } from './support/feedData';
import {
  getStepCard,
  openFollowingTab,
  openStep,
  openStepFromHome,
  openStepMenuOnHome,
} from './support/feedScreen';
import { expect, test } from './support/feedTest';

/** New, and in the person's own interest, so it is at the top of their For You feed. */
const createOwnStepAtTop = async (
  feedData: FeedData,
): Promise<{ person: TestPerson; ownStep: TestStep }> => {
  const person = await feedData.createPerson('Olive Owner', { interests: ['creativity'] });
  const journey = await feedData.createJourney(person, { category: 'creativity' });
  const [ownStep] = await feedData.createSteps(journey, { newestAt: new Date() });
  return { person, ownStep };
};

const deleteStepFromOpenMenu = async (page: Page): Promise<void> => {
  await page.getByTestId(feedTestIds.stepMenu.deleteButton).click();
  const dialog = page.getByTestId(feedTestIds.deleteStepDialog);
  await expect(dialog).toContainText(feedTexts.deleteStep.title);
  await dialog.getByTestId(testIds.common.confirmButton).click();
  await expect(dialog).toHaveCount(0);
};

test('the menu offers Delete on an own step, and Save, Report and Block on another person’s', async ({
  page,
  feedData,
}) => {
  const { person, ownStep } = await createOwnStepAtTop(feedData);
  const author = await feedData.createPerson('Avery Author');
  const [otherStep] = await feedData.createSteps(await feedData.createJourney(author));
  await feedData.follow(person, author);
  const { sheet, saveButton, shareButton, reportButton, blockButton, deleteButton, cancelButton } =
    feedTestIds.stepMenu;

  const expectOwnMenu = async () => {
    await expect(page.getByTestId(deleteButton)).toBeVisible();
    await expect(page.getByTestId(shareButton)).toBeVisible();
    await expect(page.getByTestId(saveButton)).toHaveCount(0);
    await expect(page.getByTestId(reportButton)).toHaveCount(0);
    await expect(page.getByTestId(blockButton)).toHaveCount(0);
  };
  const expectOtherMenu = async () => {
    await expect(page.getByTestId(saveButton)).toBeVisible();
    await expect(page.getByTestId(shareButton)).toBeVisible();
    await expect(page.getByTestId(reportButton)).toBeVisible();
    await expect(page.getByTestId(blockButton)).toContainText(author.displayName);
    await expect(page.getByTestId(deleteButton)).toHaveCount(0);
  };

  await signIn(page, person);
  await openStepMenuOnHome(page, ownStep);
  await expectOwnMenu();
  await page.getByTestId(cancelButton).click();
  await expect(page.getByTestId(sheet)).toHaveCount(0);

  await openFollowingTab(page);
  await openStepMenuOnHome(page, otherStep);
  await expectOtherMenu();

  await openStep(page, ownStep);
  await page.getByTestId(feedTestIds.stepDetail.moreButton).click();
  await expectOwnMenu();

  await openStep(page, otherStep);
  await page.getByTestId(feedTestIds.stepDetail.moreButton).click();
  await expectOtherMenu();
});

test('Cancel keeps an own step, and Delete on Home removes it', async ({ page, feedData }) => {
  const { person, ownStep } = await createOwnStepAtTop(feedData);
  await signIn(page, person);

  await openStepMenuOnHome(page, ownStep);
  await page.getByTestId(feedTestIds.stepMenu.deleteButton).click();
  const dialog = page.getByTestId(feedTestIds.deleteStepDialog);
  await dialog.getByTestId(testIds.common.cancelButton).click();
  await expect(dialog).toHaveCount(0);
  await expect(getStepCard(page, ownStep)).toBeVisible();

  // Cancel may lead back to the menu or to the feed; a reload starts from the feed.
  await page.reload();
  await openStepMenuOnHome(page, ownStep);
  await deleteStepFromOpenMenu(page);
  await expect(getStepCard(page, ownStep)).toHaveCount(0);
  await expect.poll(() => doesDocumentExist(`posts/${ownStep.stepId}`)).toBe(false);
});

test('Delete in step detail goes back to Home without the step', async ({ page, feedData }) => {
  const { person, ownStep } = await createOwnStepAtTop(feedData);
  await signIn(page, person);
  await openStepFromHome(page, ownStep);

  await page.getByTestId(feedTestIds.stepDetail.moreButton).click();
  await deleteStepFromOpenMenu(page);

  await expect(page.getByTestId(testIds.feed.feedList)).toBeVisible();
  await expect(getStepCard(page, ownStep)).toHaveCount(0);
  expect(await doesDocumentExist(`posts/${ownStep.stepId}`)).toBe(false);
});
