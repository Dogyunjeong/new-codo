import type { Page } from '@playwright/test';
import { feedTestIds } from '../../../src/components/feed/feedTestIds';
import { feed as feedTexts } from '../../../src/i18n/locales/en/feed';
import { signIn } from '../helpers/signIn';
import { readTextField } from './support/emulatorAdmin';
import type { TestPerson, TestStep } from './support/feedData';
import {
  expectToast,
  getStepCard,
  openFollowingTab,
  openStep,
  openStepMenuOnHome,
} from './support/feedScreen';
import { expect, test } from './support/feedTest';
import { refuseTransactions } from './support/firestoreTraffic';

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

const readReportedReason = (reporter: TestPerson, step: TestStep): Promise<string | undefined> =>
  readTextField(`reports/${reporter.userId}_${step.stepId}`, 'reason');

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
  const checkedReasons = page.getByTestId(reportTestIds.sheet).getByRole('radio', { checked: true });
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
    const allowTransactions = await refuseTransactions(page);

    await page.getByTestId(reportTestIds.sendButton).click();

    await expect(page.getByTestId(reportTestIds.sheet)).toContainText(toastTexts.reportFailed);
    await expectToast(page, toastTexts.reportFailed);
    await expect(chosenReason).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId(reportTestIds.reportedSheet)).toHaveCount(0);
    expect(await readReportedReason(follower, authorStep)).toBeUndefined();

    await allowTransactions();
    await page.getByTestId(reportTestIds.sendButton).click();
    await expectReported(page);
    expect(await readReportedReason(follower, authorStep)).toBe('violence');
  });
});
