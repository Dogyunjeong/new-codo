import type { Page } from '@playwright/test';
import { feedTestIds } from '../../../src/components/feed/feedTestIds';
import { testIds } from '../../../src/constants/testIds';
import { feed as feedTexts } from '../../../src/i18n/locales/en/feed';
import { signIn } from '../support/signIn';
import { doesDocumentExist } from '../support/storedDocuments';
import type { TestStep } from '../support/testDocuments';
import type { TestPerson } from '../support/testPeople';
import type { FeedData } from './helpers/feedData';
import {
  getStepCard,
  openFollowingTab,
  openStep,
  openStepFromHome,
  openStepMenuOnHome,
} from './helpers/feedScreen';
import { expect, test } from './helpers/feedTest';

const createPersonWithSteps = async (
  feedData: FeedData,
  count: number,
): Promise<{ person: TestPerson; ownSteps: TestStep[] }> => {
  const person = await feedData.createPerson('Olive Owner');
  const ownSteps = await feedData.createSteps(await feedData.createJourney(person), {
    count,
    newestAt: new Date(),
  });
  return { person, ownSteps };
};

const openStepDetailMenu = async (page: Page): Promise<void> => {
  await page.getByTestId(feedTestIds.stepDetail.moreButton).click();
  await expect(page.getByTestId(feedTestIds.stepMenu.sheet)).toBeVisible();
};

const deleteStepFromOpenMenu = async (page: Page): Promise<void> => {
  await page.getByTestId(feedTestIds.stepMenu.deleteButton).click();
  const dialog = page.getByTestId(feedTestIds.deleteStepDialog);
  await expect(dialog).toContainText(feedTexts.deleteStep.title);
  await dialog.getByTestId(testIds.common.confirmButton).click();
  await expect(dialog).toHaveCount(0);
};

test('the menu offers Delete and who can see it on an own step, and Save, Report and Block on another person’s', async ({
  page,
  feedData,
}) => {
  const {
    person,
    ownSteps: [ownStep],
  } = await createPersonWithSteps(feedData, 1);
  const author = await feedData.createPerson('Avery Author');
  const [otherStep] = await feedData.createSteps(await feedData.createJourney(author));
  await feedData.follow(person, author);
  const { saveButton, shareButton, reportButton, blockButton, visibilityButton, deleteButton } =
    feedTestIds.stepMenu;

  const expectOwnMenu = async () => {
    await expect(page.getByTestId(deleteButton)).toBeVisible();
    await expect(page.getByTestId(visibilityButton)).toBeVisible();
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
    await expect(page.getByTestId(visibilityButton)).toHaveCount(0);
  };

  await signIn(page, person);
  await openFollowingTab(page);
  await openStepMenuOnHome(page, otherStep);
  await expectOtherMenu();

  await openStep(page, ownStep);
  await openStepDetailMenu(page);
  await expectOwnMenu();

  await openStep(page, otherStep);
  await openStepDetailMenu(page);
  await expectOtherMenu();
});

test('Cancel keeps an own step', async ({ page, feedData }) => {
  const {
    person,
    ownSteps: [ownStep],
  } = await createPersonWithSteps(feedData, 1);
  await signIn(page, person);
  await openStepFromHome(page, ownStep);
  await openStepDetailMenu(page);

  await page.getByTestId(feedTestIds.stepMenu.deleteButton).click();
  const dialog = page.getByTestId(feedTestIds.deleteStepDialog);
  await dialog.getByTestId(testIds.common.cancelButton).click();

  await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId(feedTestIds.stepDetail.content)).toContainText(ownStep.content);
  await page.reload();
  await expect(page.getByTestId(feedTestIds.stepDetail.content)).toContainText(ownStep.content);
  expect(await doesDocumentExist(`posts/${ownStep.stepId}`)).toBe(true);
});

test('Delete goes back to Home, where the step before is the last one now', async ({
  page,
  feedData,
}) => {
  const {
    person,
    ownSteps: [lastStep, stepBefore],
  } = await createPersonWithSteps(feedData, 2);
  await signIn(page, person);
  await openStepFromHome(page, lastStep);

  await openStepDetailMenu(page);
  await deleteStepFromOpenMenu(page);

  await expect(page.getByTestId(testIds.feed.feedList)).toBeVisible();
  await expect(getStepCard(page, stepBefore)).toBeVisible();
  await expect(getStepCard(page, lastStep)).toHaveCount(0);
  await expect(page.getByText(lastStep.content)).toHaveCount(0);
  expect(await doesDocumentExist(`posts/${lastStep.stepId}`)).toBe(false);
  expect(await doesDocumentExist(`posts/${stepBefore.stepId}`)).toBe(true);
});
