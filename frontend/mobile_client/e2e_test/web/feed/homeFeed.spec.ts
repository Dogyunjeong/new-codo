import type { Locator, Page } from '@playwright/test';
import { createTestIds } from '../../../src/components/create/createTestIds';
import { feedTestIds } from '../../../src/components/feed/feedTestIds';
import { testIds } from '../../../src/constants/testIds';
import { common as commonTexts } from '../../../src/i18n/locales/en/common';
import { home as homeTexts } from '../../../src/i18n/locales/en/home';
import { cutFirestoreOff } from '../support/firestoreConnection';
import { signIn } from '../support/signIn';
import type { TestStep } from '../support/testDocuments';
import type { TestPerson } from '../support/testPeople';
import { getFeedTab, getStepCard, openFeedTab, openFollowingTab } from './helpers/feedScreen';
import { expect, test } from './helpers/feedTest';
import {
  collectQueries,
  cutConnectionAfterSave,
  isFeedPageQuery,
  refuseQueries,
} from './helpers/firestoreTraffic';

const STEPS_PER_PAGE = 20;

const getAllStories = (page: Page): Locator => page.locator('[data-testid^="post-card-"]');

test('loads the feed once when Home opens', async ({ page, follower }) => {
  await signIn(page, follower);
  // Lets the feed after the sign-in finish, so that only the reload is counted.
  await expect(getAllStories(page).first()).toBeVisible();
  const postQueries = collectQueries(page, 'posts');

  await page.reload();
  await expect(getFeedTab(page, homeTexts.tabs.forYou)).toHaveAttribute('aria-selected', 'true');
  await expect(getAllStories(page).first()).toBeVisible();
  // A second load would start right after the first one, from an effect or a focus event.
  await page.waitForTimeout(3000);

  expect(postQueries.filter(isFeedPageQuery)).toHaveLength(1);
  // Each story asks for its own surroundings, and nothing is asked for twice.
  const uniqueQueries = new Set(postQueries.map((query) => JSON.stringify(query)));
  expect(postQueries).toHaveLength(uniqueQueries.size);
});

test('For You shows everyone, Following only followed people, a category only its own journeys', async ({
  page,
  feedData,
  follower,
  author,
}) => {
  const stranger = await feedData.createPerson('Sasha Stranger');
  const createNewStep = async (person: TestPerson): Promise<TestStep> => {
    const [step] = await feedData.createSteps(await feedData.createJourney(person), {
      newestAt: new Date(),
    });
    return step;
  };
  const followedStep = await createNewStep(author);
  const strangerStep = await createNewStep(stranger);
  const ownStep = await createNewStep(follower);
  await signIn(page, follower);

  await expect(getFeedTab(page, homeTexts.tabs.forYou)).toHaveAttribute('aria-selected', 'true');
  await expect(getStepCard(page, strangerStep)).toBeVisible();
  await expect(getStepCard(page, followedStep)).toBeVisible();
  await expect(getStepCard(page, ownStep)).toBeVisible();

  await openFollowingTab(page);
  await expect(getStepCard(page, followedStep)).toBeVisible();
  await expect(getStepCard(page, strangerStep)).toHaveCount(0);
  await expect(getStepCard(page, ownStep)).toHaveCount(0);

  await openFeedTab(page, commonTexts.categories.other);
  await expect(getStepCard(page, strangerStep)).toBeVisible();
  await openFeedTab(page, commonTexts.categories.healing);
  await expect(getStepCard(page, strangerStep)).toHaveCount(0);
});

test('a journey has one card with its earlier steps as tiles, also when its steps fill more than a page', async ({
  page,
  feedData,
  follower,
  author,
}) => {
  const [newestStep, stepBefore] = await feedData.createSteps(
    await feedData.createJourney(author),
    {
      count: STEPS_PER_PAGE + 5,
    },
  );
  const [stepOfOlderJourney] = await feedData.createSteps(await feedData.createJourney(author), {
    newestAt: new Date('2020-05-01T12:00:00Z'),
  });
  await signIn(page, follower);

  await openFollowingTab(page);

  await expect(getStepCard(page, newestStep)).toBeVisible();
  await expect(page.getByTestId(testIds.feed.journeyStepTile(stepBefore.stepId))).toContainText(
    stepBefore.content,
  );
  // It is on the second page, which loads by itself: one story leaves nothing to scroll.
  await expect(getStepCard(page, stepOfOlderJourney)).toBeVisible();
  await expect(getAllStories(page)).toHaveCount(2);
});

test('scrolling to the end loads every older step once', async ({
  page,
  feedData,
  follower,
  author,
}) => {
  const steps = await feedData.createStepsInSeparateJourneys(author, {
    count: 2 * STEPS_PER_PAGE + 5,
  });
  await signIn(page, follower);
  // Lets the first feed finish, so that only queries of Following are counted.
  await expect(getAllStories(page).first()).toBeVisible();
  const postQueries = collectQueries(page, 'posts');
  await openFollowingTab(page);
  await expect(getStepCard(page, steps[0])).toBeVisible();
  expect(postQueries.filter(isFeedPageQuery)).toHaveLength(1);

  await page.getByTestId(testIds.feed.feedList).hover();
  await expect(async () => {
    await page.mouse.wheel(0, 1500);
    await expect(getStepCard(page, steps[steps.length - 1])).toBeInViewport({ timeout: 500 });
  }).toPass({ timeout: 60_000 });

  await expect(getStepCard(page, steps[steps.length - 1])).toHaveCount(1);
  expect(postQueries.filter(isFeedPageQuery)).toHaveLength(3);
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
    const restoreConnection = await cutFirestoreOff(page);

    await openFollowingTab(page);
    const errorState = page.getByTestId(feedTestIds.home.error);
    await expect(errorState).toContainText(homeTexts.loadFailed, { timeout: 30_000 });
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
    await page.getByTestId(testIds.feed.addStepButton).click();
    await page.getByTestId(createTestIds.contentInput).fill('Shared just before the tunnel');
    await expect(page.getByTestId(createTestIds.shareButton)).toBeEnabled();
    await cutConnectionAfterSave(page, 'posts');

    await page.getByTestId(createTestIds.shareButton).click();

    await expect(page.getByText(homeTexts.refreshFailed)).toBeVisible({ timeout: 30_000 });
    await expect(getStepCard(page, authorStep)).toBeVisible();
    await expect(page.getByTestId(feedTestIds.home.error)).toHaveCount(0);
  });

  test('shows an error, and Try Again brings the steps', async ({ page, follower, authorStep }) => {
    await signIn(page, follower);
    const allowQueries = await refuseQueries(page, 'posts');

    await openFollowingTab(page);
    const errorState = page.getByTestId(feedTestIds.home.error);
    await expect(errorState).toContainText(homeTexts.loadFailed);
    await expect(getStepCard(page, authorStep)).toHaveCount(0);

    await allowQueries();
    await errorState.getByTestId(testIds.common.retryButton).click();
    await expect(getStepCard(page, authorStep)).toBeVisible();
    await expect(errorState).toHaveCount(0);
  });
});
