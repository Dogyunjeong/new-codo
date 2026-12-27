import type { Locator, Page } from '@playwright/test';
import { feedTestIds } from '../../../src/components/feed/feedTestIds';
import { testIds } from '../../../src/constants/testIds';
import { feed as feedTexts } from '../../../src/i18n/locales/en/feed';
import { signIn } from '../helpers/signIn';
import type { TestPerson } from './support/feedData';
import {
  getStepCard,
  goBackFromStep,
  openFollowingTab,
  openStep,
  openStepFromHome,
} from './support/feedScreen';
import { expect, test } from './support/feedTest';

const getAuthorButton = (container: Locator, { displayName }: TestPerson): Locator =>
  container.getByRole('button', { name: new RegExp(`^${displayName}, `) });

const getShownStepAuthor = (page: Page, author: TestPerson): Locator =>
  getAuthorButton(page.getByTestId(feedTestIds.stepDetail.content), author);

/** Both presses reach the button before the app has drawn the next screen. */
const pressTwiceAtOnce = (button: Locator): Promise<void> =>
  button.evaluate((element: HTMLElement) => {
    element.click();
    element.click();
  });

const expectProfileTabOpen = async (page: Page, { username }: TestPerson): Promise<void> => {
  await expect(page).toHaveURL(/\/profile$/);
  // One tab bar: the tabs were not opened a second time.
  await expect(page.getByTestId(testIds.navigation.profileTab)).toHaveCount(1);
  await expect(page.getByTestId(feedTestIds.stepDetail.content)).toHaveCount(0);
  await expect(page.getByText(`@${username}`, { exact: true })).toBeVisible();
};

test.describe('your own name in step detail', () => {
  test('opens the Profile tab of the same tabs, with one Home', async ({ page, feedData }) => {
    const person = await feedData.createPerson('Olive Owner', { interests: ['creativity'] });
    const [ownStep] = await feedData.createSteps(
      await feedData.createJourney(person, { category: 'creativity' }),
      { newestAt: new Date() },
    );
    await signIn(page, person);
    await openStepFromHome(page, ownStep);

    await getShownStepAuthor(page, person).click();

    await expectProfileTabOpen(page, person);
    await expect(page.getByTestId(testIds.feed.feedList)).toHaveCount(1);

    await page.getByTestId(testIds.navigation.homeTab).click();
    await expect(getStepCard(page, ownStep)).toBeVisible();
  });

  test('opens the Profile tab when the step was opened from a link', async ({ page, feedData }) => {
    const person = await feedData.createPerson('Olive Owner');
    const [ownStep] = await feedData.createSteps(await feedData.createJourney(person));
    await signIn(page, person);
    await openStep(page, ownStep);

    await getShownStepAuthor(page, person).click();

    await expectProfileTabOpen(page, person);
  });
});

test.describe('a double tap', () => {
  test('opens a step once', async ({ page, follower, authorStep }) => {
    await signIn(page, follower);
    await openFollowingTab(page);

    await pressTwiceAtOnce(page.getByTestId(testIds.feed.commentButton(authorStep.stepId)));
    await expect(page.getByTestId(feedTestIds.stepDetail.content)).toContainText(
      authorStep.content,
    );
    await expect(page.getByTestId(feedTestIds.stepDetail.content)).toHaveCount(1);

    await goBackFromStep(page);
    await expect(getStepCard(page, authorStep)).toBeVisible();
    await expect(page.getByTestId(feedTestIds.stepDetail.content)).toHaveCount(0);
  });

  test('opens a profile once', async ({ page, follower, author, authorStep }) => {
    await signIn(page, follower);
    await openFollowingTab(page);

    await pressTwiceAtOnce(getAuthorButton(getStepCard(page, authorStep), author));
    await expect(page).toHaveURL(new RegExp(`/user/${author.userId}$`));

    await page.goBack();
    await expect(page).not.toHaveURL(/\/user\//);
    await expect(getStepCard(page, authorStep)).toBeVisible();
  });
});

test('the empty Following feed loads again after following someone', async ({ page, feedData }) => {
  const newcomer = await feedData.createPerson('Noor Newcomer');
  const author = await feedData.createPerson('Avery Author');
  const [authorStep] = await feedData.createSteps(await feedData.createJourney(author));
  await signIn(page, newcomer);
  await openFollowingTab(page);
  await expect(page.getByTestId(feedTestIds.home.empty)).toContainText(
    feedTexts.emptyFollowing.title,
  );

  await page.getByTestId(`${feedTestIds.home.empty}-action-button`).click();
  await expect(page).toHaveURL(/\/discover$/);
  await feedData.follow(newcomer, author);
  await page.getByTestId(testIds.navigation.homeTab).click();

  await expect(getStepCard(page, authorStep)).toBeVisible();
  await expect(page.getByTestId(feedTestIds.home.empty)).toHaveCount(0);
});
