import type { Page } from '@playwright/test';
import { feedTestIds } from '../../../src/components/feed/feedTestIds';
import { testIds } from '../../../src/constants/testIds';
import { feed as feedTexts } from '../../../src/i18n/locales/en/feed';
import { cutFirestoreOff } from '../support/firestoreConnection';
import { signIn } from '../support/signIn';
import { openStep } from './helpers/feedScreen';
import { expect, test } from './helpers/feedTest';

const expectStepNotFound = async (page: Page): Promise<void> => {
  const notFound = page.getByTestId(feedTestIds.stepDetail.notFound);
  await expect(notFound).toContainText(feedTexts.stepDetail.notFound.title);
  await expect(page.getByTestId(feedTestIds.stepDetail.moreButton)).toHaveCount(0);
  await expect(page.getByTestId(feedTestIds.comments.input)).toHaveCount(0);
};

test('opens from a link with its comments and no errors', async ({
  page,
  follower,
  authorStep,
}) => {
  await signIn(page, follower);
  await openStep(page, authorStep);

  await expect(page.getByTestId(feedTestIds.comments.empty)).toBeVisible();
  await expect(page.getByTestId(feedTestIds.comments.input)).toBeVisible();
});

test('a step that does not exist leads to Home', async ({ page, follower }) => {
  await signIn(page, follower);
  await page.goto('/step/e2e-step-that-does-not-exist');
  await expectStepNotFound(page);

  await page.getByTestId(`${feedTestIds.stepDetail.notFound}-action-button`).click();
  await expect(page.getByTestId(testIds.feed.feedList)).toBeVisible();
});

test.describe('when the step cannot be read', () => {
  test.use({ isConsoleErrorExpected: true });

  test('another person’s private step reads as not available', async ({
    page,
    feedData,
    follower,
    author,
  }) => {
    const journey = await feedData.createJourney(author, { isPrivate: true });
    const [privateStep] = await feedData.createSteps(journey);
    await signIn(page, follower);

    await page.goto(`/step/${privateStep.stepId}`);

    await expectStepNotFound(page);
    await expect(page.getByText(privateStep.content)).toHaveCount(0);
  });

  test('without a connection it shows an error, and Try Again brings the step', async ({
    page,
    follower,
    authorStep,
  }) => {
    await signIn(page, follower);
    const restoreConnection = await cutFirestoreOff(page);

    await page.goto(`/step/${authorStep.stepId}`);
    const errorState = page.getByTestId(feedTestIds.stepDetail.error);
    await expect(errorState).toContainText(feedTexts.stepDetail.error.title, { timeout: 30_000 });
    await expect(page.getByTestId(feedTestIds.comments.input)).toHaveCount(0);

    await restoreConnection();
    await expect(async () => {
      await errorState.getByTestId(testIds.common.retryButton).click({ timeout: 1000 });
      await expect(page.getByTestId(feedTestIds.stepDetail.content)).toContainText(
        authorStep.content,
        { timeout: 5000 },
      );
    }).toPass({ timeout: 60_000 });
  });
});
