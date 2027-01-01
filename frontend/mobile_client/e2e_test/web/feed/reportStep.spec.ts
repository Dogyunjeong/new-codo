import type { Page } from '@playwright/test';
import { feedTestIds } from '../../../src/components/feed/feedTestIds';
import { testIds } from '../../../src/constants/testIds';
import { feed as feedTexts } from '../../../src/i18n/locales/en/feed';
import { holdFirestoreWrites, refuseFirestoreWrites } from '../support/firestoreConnection';
import { signIn } from '../support/signIn';
import { readDocument } from '../support/storedDocuments';
import type { TestStep } from '../support/testDocuments';
import type { TestPerson } from '../support/testPeople';
import {
  expectToast,
  getStepCard,
  openFollowingTab,
  openStep,
  openStepMenuOnHome,
  pressTwiceAtOnce,
  slowDownFades,
} from './helpers/feedScreen';
import { expect, test } from './helpers/feedTest';
import { countSaves } from './helpers/firestoreTraffic';

const { reportStep: reportTestIds, stepMenu: menuTestIds } = feedTestIds;
const { reportStep: reportTexts, toasts: toastTexts } = feedTexts;

const openReportFromMenu = async (page: Page): Promise<void> => {
  await page.getByTestId(menuTestIds.reportButton).click();
  await expect(page.getByTestId(reportTestIds.sheet)).toContainText(reportTexts.title);
  await expect(page.getByTestId(menuTestIds.sheet)).toHaveCount(0);
};

const openReportOnHome = async (page: Page, step: TestStep): Promise<void> => {
  await openStepMenuOnHome(page, step);
  await openReportFromMenu(page);
};

/** Undefined when nothing was reported. */
const readReportedReason = async (reporter: TestPerson, step: TestStep) =>
  (await readDocument(`reports/${reporter.userId}_${step.stepId}`))?.reason;

const expectReported = async (page: Page): Promise<void> => {
  await expect(page.getByTestId(reportTestIds.reportedSheet)).toContainText(
    reportTexts.reported.title,
  );
  await expect(page.getByTestId(reportTestIds.sheet)).toHaveCount(0);
};

test('Send Report is off until a reason is chosen, and only one can be', async ({
  page,
  follower,
  authorStep,
}) => {
  const sendButton = page.getByTestId(reportTestIds.sendButton);
  const checkedReasons = page
    .getByTestId(reportTestIds.sheet)
    .getByRole('radio', { checked: true });
  await signIn(page, follower);
  await openFollowingTab(page);
  await openReportOnHome(page, authorStep);

  await expect(page.getByRole('radiogroup', { name: reportTexts.title })).toBeVisible();
  await expect(sendButton).toBeDisabled();
  await expect(checkedReasons).toHaveCount(0);

  await page.getByRole('radio', { name: reportTexts.reasons.spam }).click();
  await expect(sendButton).toBeEnabled();
  await page.getByRole('radio', { name: reportTexts.reasons.selfHarm }).click();
  await expect(checkedReasons).toHaveCount(1);
  await expect(checkedReasons).toHaveAccessibleName(reportTexts.reasons.selfHarm);
});

test('Space chooses a reason', async ({ page, follower, authorStep }) => {
  const reason = page.getByTestId(reportTestIds.reason('nudity'));
  await signIn(page, follower);
  await openFollowingTab(page);
  await openReportOnHome(page, authorStep);

  await reason.focus();
  await page.keyboard.press('Space');

  await expect(reason).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId(reportTestIds.sendButton)).toBeEnabled();
});

test('a sent report ends in the thanks sheet, and the step stays', async ({
  page,
  follower,
  authorStep,
}) => {
  await signIn(page, follower);
  await openFollowingTab(page);
  await openReportOnHome(page, authorStep);

  await page.getByTestId(reportTestIds.reason('spam')).click();
  await page.getByTestId(reportTestIds.sendButton).click();

  await expectReported(page);
  await page.getByTestId(reportTestIds.doneButton).click();
  await expect(page.getByTestId(reportTestIds.reportedSheet)).toHaveCount(0);
  await expect(getStepCard(page, authorStep)).toBeVisible();
});

test('a report from step detail is saved with its reason', async ({
  page,
  follower,
  authorStep,
}) => {
  await signIn(page, follower);
  await openStep(page, authorStep);
  await page.getByTestId(feedTestIds.stepDetail.moreButton).click();
  await openReportFromMenu(page);
  expect(await readReportedReason(follower, authorStep)).toBeUndefined();

  await page.getByTestId(reportTestIds.reason('bullying')).click();
  await page.getByTestId(reportTestIds.sendButton).click();

  await expectReported(page);
  expect(await readReportedReason(follower, authorStep)).toBe('bullying');
});

test('reporting the same step again ends in the same thanks sheet', async ({
  page,
  follower,
  authorStep,
}) => {
  const reportOnHome = async (reason: string) => {
    await openReportOnHome(page, authorStep);
    await expect(page.getByTestId(reportTestIds.sendButton)).toBeDisabled();
    await page.getByTestId(reportTestIds.reason(reason)).click();
    await page.getByTestId(reportTestIds.sendButton).click();
    await expectReported(page);
    await page.getByTestId(reportTestIds.doneButton).click();
    await expect(page.getByTestId(reportTestIds.reportedSheet)).toHaveCount(0);
  };
  await signIn(page, follower);
  await openFollowingTab(page);

  await reportOnHome('spam');
  await reportOnHome('other');
  // The first report counts.
  expect(await readReportedReason(follower, authorStep)).toBe('spam');
});

test('the next report starts without the thanks of the last one', async ({
  page,
  feedData,
  follower,
  author,
}) => {
  const [firstStep, secondStep] = await feedData.createStepsInSeparateJourneys(author, {
    count: 2,
  });
  await signIn(page, follower);
  await openFollowingTab(page);
  await openReportOnHome(page, firstStep);
  await page.getByTestId(reportTestIds.reason('spam')).click();
  await page.getByTestId(reportTestIds.sendButton).click();
  await expectReported(page);
  await page.getByTestId(reportTestIds.doneButton).click();
  await expect(page.getByTestId(reportTestIds.reportedSheet)).toHaveCount(0);

  await openReportOnHome(page, secondStep);

  await expect(page.getByText(reportTexts.reported.title)).toHaveCount(0);
});

test('a double press on Send Report sends it once', async ({ page, follower, authorStep }) => {
  await signIn(page, follower);
  await openFollowingTab(page);
  await openReportOnHome(page, authorStep);
  await page.getByTestId(reportTestIds.reason('spam')).click();
  const getSavesCount = countSaves(page, 'reports');

  await pressTwiceAtOnce(page.getByTestId(reportTestIds.sendButton));

  await expectReported(page);
  expect(getSavesCount()).toBe(1);
});

test('a second click right after Report Step does not reach the card behind the menu', async ({
  page,
  feedData,
  follower,
  author,
}) => {
  const other = await feedData.createPerson('Sasha Stranger');
  await feedData.follow(follower, other);
  const [otherStep] = await feedData.createSteps(await feedData.createJourney(other), {
    newestAt: new Date(),
  });
  const [authorStep] = await feedData.createSteps(await feedData.createJourney(author));
  await signIn(page, follower);
  await openFollowingTab(page);
  await expect(getStepCard(page, authorStep)).toBeVisible();
  const otherMoreButton = await page
    .getByTestId(testIds.feed.moreButton(otherStep.stepId))
    .boundingBox();
  await openStepMenuOnHome(page, authorStep);
  await slowDownFades(page);

  // By position, like a finger: it presses whatever is on top there while the menu fades out.
  await page.getByTestId(menuTestIds.reportButton).click();
  await page.mouse.click(otherMoreButton!.x + 22, otherMoreButton!.y + 22);

  await expect(page.getByTestId(reportTestIds.sheet)).toContainText(
    author.displayName.split(' ')[0],
  );
  await expect(page.getByTestId(reportTestIds.sheet)).not.toContainText('Sasha');
});

test('an answer after the sheet was closed leaves the menu of the next step alone', async ({
  page,
  feedData,
  follower,
  author,
}) => {
  const [firstStep, secondStep] = await feedData.createStepsInSeparateJourneys(author, {
    count: 2,
  });
  const press = (testId: string) =>
    page.getByTestId(testId).evaluate((element: HTMLElement) => element.click());
  await signIn(page, follower);
  await openFollowingTab(page);
  await openReportOnHome(page, firstStep);
  await page.getByTestId(reportTestIds.reason('spam')).click();
  const releaseFirestoreWrites = await holdFirestoreWrites(page);
  await page.getByTestId(reportTestIds.sendButton).click();
  await slowDownFades(page);

  // Without waiting, so that the menu opens while the report sheet is still fading out.
  await press(reportTestIds.cancelButton);
  await press(testIds.feed.moreButton(secondStep.stepId));
  releaseFirestoreWrites();

  // Not only at the end: the thanks must not even show for a moment.
  const thanksForWrongStep = page
    .getByTestId(reportTestIds.reportedSheet)
    .waitFor({ state: 'attached', timeout: 2500 });
  await expect(thanksForWrongStep).rejects.toThrow();
  expect(await readReportedReason(follower, firstStep)).toBe('spam');
  await expect(page.getByTestId(menuTestIds.sheet)).toBeVisible();
});

test('Cancel sends nothing and forgets the reason', async ({ page, follower, authorStep }) => {
  await signIn(page, follower);
  await openFollowingTab(page);
  await openReportOnHome(page, authorStep);
  await page.getByTestId(reportTestIds.reason('spam')).click();

  await page.getByTestId(reportTestIds.cancelButton).click();

  await expect(page.getByTestId(reportTestIds.sheet)).toHaveCount(0);
  await expect(page.getByTestId(reportTestIds.reportedSheet)).toHaveCount(0);
  await expect(getStepCard(page, authorStep)).toBeVisible();
  expect(await readReportedReason(follower, authorStep)).toBeUndefined();

  await openReportOnHome(page, authorStep);
  await expect(page.getByTestId(reportTestIds.sendButton)).toBeDisabled();
});

test.describe('when the server refuses a report', () => {
  test.use({ isConsoleErrorExpected: true });

  test('the sheet keeps the reason, and Send Report works afterwards', async ({
    page,
    follower,
    authorStep,
  }) => {
    const chosenReason = page.getByTestId(reportTestIds.reason('violence'));
    await signIn(page, follower);
    await openFollowingTab(page);
    await openReportOnHome(page, authorStep);
    await chosenReason.click();
    const allowFirestoreWrites = await refuseFirestoreWrites(page);

    await page.getByTestId(reportTestIds.sendButton).click();

    await expect(page.getByTestId(reportTestIds.sheet)).toContainText(toastTexts.reportFailed);
    await expectToast(page, toastTexts.reportFailed);
    await expect(chosenReason).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId(reportTestIds.reportedSheet)).toHaveCount(0);
    expect(await readReportedReason(follower, authorStep)).toBeUndefined();

    await allowFirestoreWrites();
    await page.getByTestId(reportTestIds.sendButton).click();
    await expectReported(page);
    expect(await readReportedReason(follower, authorStep)).toBe('violence');
  });
});
