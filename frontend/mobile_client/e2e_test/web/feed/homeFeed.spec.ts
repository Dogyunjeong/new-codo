import { createTestIds } from '../../../src/components/create/createTestIds';
import { feedTestIds } from '../../../src/components/feed/feedTestIds';
import { homeTestIds } from '../../../src/components/home/homeTestIds';
import { testIds } from '../../../src/constants/testIds';
import { common as commonTexts } from '../../../src/i18n/locales/en/common';
import { feed as feedTexts } from '../../../src/i18n/locales/en/feed';
import { home as homeTexts } from '../../../src/i18n/locales/en/home';
import { signIn } from '../helpers/signIn';
import { getFeedTab, getStepCard, openFeedTab, openFollowingTab } from './support/feedScreen';
import { expect, test } from './support/feedTest';
import {
  countQueries,
  cutConnection,
  cutConnectionAtQuery,
  refuseQueries,
} from './support/firestoreTraffic';

const STEPS_PER_PAGE = 20;

test('loads the feed once when Home opens', async ({ page, follower }) => {
  await signIn(page, follower);
  // Lets the feed after the sign-in finish, so that only the reload is counted.
  await expect(page.locator('[data-testid^="post-card-"]').first()).toBeVisible();
  const getFeedQueriesCount = countQueries(page, 'posts');

  await page.reload();
  await expect(getFeedTab(page, feedTexts.tabs.forYou)).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('[data-testid^="post-card-"]').first()).toBeVisible();
  // A second load would start right after the first one, from an effect or a focus event.
  await page.waitForTimeout(3000);

  expect(getFeedQueriesCount()).toBe(1);
});

test('each tab shows its own steps', async ({ page, feedData, follower, author }) => {
  const stranger = await feedData.createPerson('Sasha Stranger');
  const [followedStep] = await feedData.createSteps(
    await feedData.createJourney(author, { category: 'career' }),
    { newestAt: new Date() },
  );
  const [strangerStep] = await feedData.createSteps(
    await feedData.createJourney(stranger, { category: 'healing' }),
    { newestAt: new Date() },
  );
  await signIn(page, follower);

  await openFollowingTab(page);
  await expect(getStepCard(page, followedStep)).toBeVisible();
  await expect(getStepCard(page, strangerStep)).toHaveCount(0);

  await openFeedTab(page, commonTexts.categories.healing);
  await expect(getStepCard(page, strangerStep)).toBeVisible();
  await expect(getStepCard(page, followedStep)).toHaveCount(0);

  await openFeedTab(page, commonTexts.categories.career);
  await expect(getStepCard(page, followedStep)).toBeVisible();
  await expect(getStepCard(page, strangerStep)).toHaveCount(0);
});

test('scrolling to the end loads every older step once', async ({
  page,
  feedData,
  follower,
  author,
}) => {
  const steps = await feedData.createSteps(await feedData.createJourney(author), {
    count: 2 * STEPS_PER_PAGE + 5,
  });
  await signIn(page, follower);
  // Lets the first feed finish, so that only queries of Following are counted.
  await expect(page.locator('[data-testid^="post-card-"]').first()).toBeVisible();
  const getFeedQueriesCount = countQueries(page, 'posts');
  await openFollowingTab(page);
  await expect(getStepCard(page, steps[0])).toBeVisible();
  expect(getFeedQueriesCount()).toBe(1);

  await page.getByTestId(testIds.feed.feedList).hover();
  await expect(async () => {
    await page.mouse.wheel(0, 1500);
    await expect(getStepCard(page, steps[steps.length - 1])).toBeInViewport({ timeout: 500 });
  }).toPass({ timeout: 60_000 });

  await expect(getStepCard(page, steps[steps.length - 1])).toHaveCount(1);
  expect(getFeedQueriesCount()).toBe(3);
});

test('Following is empty for a person who follows no one, and leads to Discover', async ({
  page,
  feedData,
}) => {
  await signIn(page, await feedData.createPerson('Noor Newcomer'));

  await openFollowingTab(page);
  const emptyState = page.getByTestId(feedTestIds.home.empty);
  await expect(emptyState).toContainText(homeTexts.emptyFollowing.title);
  await expect(emptyState).toContainText(homeTexts.emptyFollowing.message);
  await expect(page.getByTestId(feedTestIds.home.error)).toHaveCount(0);

  await page.getByTestId(`${feedTestIds.home.empty}-action-button`).click();
  await expect(page).toHaveURL(/\/discover$/);
});

test.describe('when the feed cannot load', () => {
  test.use({ isConsoleErrorExpected: true });

  test('without a connection Following shows an error, not an empty feed', async ({
    page,
    follower,
    authorStep,
  }) => {
    await signIn(page, follower);
    const restoreConnection = await cutConnection(page);

    await openFollowingTab(page);
    const errorState = page.getByTestId(feedTestIds.home.error);
    await expect(errorState).toContainText(feedTexts.error.title, { timeout: 30_000 });
    await expect(page.getByTestId(feedTestIds.home.empty)).toHaveCount(0);

    await restoreConnection();
    await expect(async () => {
      await errorState.getByTestId(testIds.common.retryButton).click({ timeout: 1000 });
      await expect(getStepCard(page, authorStep)).toBeVisible({ timeout: 5000 });
    }).toPass({ timeout: 60_000 });
  });

  // In the browser only a new step refreshes Home; there is no pull to refresh.
  test('a refresh without a connection keeps the loaded steps', async ({
    page,
    feedData,
    follower,
    authorStep,
  }) => {
    await feedData.createJourney(follower);
    await signIn(page, follower);
    await openFollowingTab(page);
    await expect(getStepCard(page, authorStep)).toBeVisible();
    await page.getByTestId(homeTestIds.ownJourney.nextStep).click();
    await page.getByTestId(createTestIds.contentInput).fill('Shared just before the tunnel');
    await expect(page.getByTestId(createTestIds.shareButton)).toBeEnabled();
    await cutConnectionAtQuery(page, 'posts');

    await page.getByTestId(createTestIds.shareButton).click();

    await expect(page.getByText(feedTexts.toasts.refreshFailed)).toBeVisible({ timeout: 30_000 });
    await expect(getStepCard(page, authorStep)).toBeVisible();
    await expect(page.getByTestId(feedTestIds.home.error)).toHaveCount(0);
  });

  test('shows an error, and Try Again brings the steps', async ({ page, follower, authorStep }) => {
    await signIn(page, follower);
    const allowQueries = await refuseQueries(page, 'posts');

    await openFollowingTab(page);
    const errorState = page.getByTestId(feedTestIds.home.error);
    await expect(errorState).toContainText(feedTexts.error.title);
    await expect(getStepCard(page, authorStep)).toHaveCount(0);

    await allowQueries();
    await errorState.getByTestId(testIds.common.retryButton).click();
    await expect(getStepCard(page, authorStep)).toBeVisible();
    await expect(errorState).toHaveCount(0);
  });
});
