import type { Page } from '@playwright/test';
import { feedTestIds } from '../../../src/components/feed/feedTestIds';
import { testIds } from '../../../src/constants/testIds';
import { feed as feedTexts } from '../../../src/i18n/locales/en/feed';
import { home as homeTexts } from '../../../src/i18n/locales/en/home';
import { refuseFirestoreWrites } from '../support/firestoreConnection';
import { signIn } from '../support/signIn';
import { doesDocumentExist } from '../support/storedDocuments';
import { getBlockPath, getFollowPath, type TestStep } from '../support/testDocuments';
import type { TestPerson } from '../support/testPeople';
import {
  expectToast,
  getFeedTab,
  getQuoteOnCardOf,
  getStepCard,
  openFeedTab,
  openFollowingTab,
  openStep,
  openStepFromHome,
  openStepMenuOnHome,
  pressTwiceAtOnce,
} from './helpers/feedScreen';
import { expect, test as feedTest } from './helpers/feedTest';
import { countSaves } from './helpers/firestoreTraffic';

interface BlockFixtures {
  /** In two journeys, so Home shows both. */
  authorSteps: TestStep[];
  /** Another person the follower follows. */
  friend: TestPerson;
  /** By `friend`, and quotes the first of `authorSteps`. */
  quotingStep: TestStep;
}

const test = feedTest.extend<BlockFixtures>({
  // New, so that For You shows all of them on its first page.
  authorSteps: async ({ feedData, author }, provide) => {
    await provide(
      await feedData.createStepsInSeparateJourneys(author, { count: 2, newestAt: new Date() }),
    );
  },

  friend: async ({ feedData, follower }, provide) => {
    const friend = await feedData.createPerson('Frankie Friend');
    await feedData.follow(follower, friend);
    await provide(friend);
  },

  quotingStep: async ({ feedData, author, authorSteps, friend }, provide) => {
    const journey = await feedData.createJourney(friend);
    const [quotingStep] = await feedData.createSteps(journey, {
      newestAt: new Date(),
      inspiredBy: { step: authorSteps[0], author },
    });
    await provide(quotingStep);
  },
});

const withName = (text: string, { displayName }: TestPerson): string =>
  text.replace('{{name}}', displayName);

const blockInOpenDialog = async (page: Page, person: TestPerson): Promise<void> => {
  const dialog = page.getByTestId(feedTestIds.blockPersonDialog);
  await expect(dialog).toContainText(withName(feedTexts.blockPerson.title, person));
  await dialog.getByTestId(testIds.common.confirmButton).click();
  await expect(dialog).toHaveCount(0);
};

const blockFromOpenMenu = async (page: Page, person: TestPerson): Promise<void> => {
  await page.getByTestId(feedTestIds.stepMenu.blockButton).click();
  await blockInOpenDialog(page, person);
};

const doesBlockExist = (blocker: TestPerson, blocked: TestPerson): Promise<boolean> =>
  doesDocumentExist(getBlockPath(blocker.userId, blocked.userId));

const doesFollowExist = (follower: TestPerson, followed: TestPerson): Promise<boolean> =>
  doesDocumentExist(getFollowPath(follower.userId, followed.userId));

const expectBlockedToast = (page: Page, person: TestPerson): Promise<void> =>
  expectToast(page, withName(feedTexts.toasts.blocked, person));

const expectNoStepsOf = (page: Page, steps: TestStep[]): Promise<void[]> =>
  Promise.all(steps.map((step) => expect(getStepCard(page, step)).toHaveCount(0)));

test('Block in the menu asks first, then takes every step and quote of that person away', async ({
  page,
  follower,
  author,
  authorSteps,
  quotingStep,
}) => {
  await signIn(page, follower);
  await openFollowingTab(page);
  await expect(getStepCard(page, authorSteps[1])).toBeVisible();
  await expect(getQuoteOnCardOf(getStepCard(page, quotingStep), author)).toBeVisible();

  await openStepMenuOnHome(page, authorSteps[0]);
  await page.getByTestId(feedTestIds.stepMenu.blockButton).click();
  await expect(page.getByTestId(feedTestIds.stepMenu.sheet)).toHaveCount(0);
  await expect(getStepCard(page, authorSteps[0])).toHaveCount(1);
  await blockInOpenDialog(page, author);

  await expectBlockedToast(page, author);
  await expectNoStepsOf(page, authorSteps);
  await expect(getStepCard(page, quotingStep)).toBeVisible();
  await expect(getQuoteOnCardOf(page, author)).toHaveCount(0);
});

test('Block in the thanks sheet takes the steps and quotes away too', async ({
  page,
  follower,
  author,
  authorSteps,
  quotingStep,
}) => {
  await signIn(page, follower);
  await openFollowingTab(page);
  await openStepMenuOnHome(page, authorSteps[0]);
  await page.getByTestId(feedTestIds.stepMenu.reportButton).click();
  await page.getByTestId(feedTestIds.reportStep.reason('spam')).click();
  await page.getByTestId(feedTestIds.reportStep.sendButton).click();

  await page.getByTestId(feedTestIds.reportStep.blockButton).click();
  await expect(page.getByTestId(feedTestIds.reportStep.reportedSheet)).toHaveCount(0);
  await blockInOpenDialog(page, author);

  await expectBlockedToast(page, author);
  await expectNoStepsOf(page, authorSteps);
  await expect(getStepCard(page, quotingStep)).toBeVisible();
  await expect(getQuoteOnCardOf(page, author)).toHaveCount(0);
});

test('after a reload the blocked person stays away and is no longer followed', async ({
  page,
  follower,
  author,
  authorSteps,
  quotingStep,
}) => {
  await signIn(page, follower);
  await openFollowingTab(page);
  await openStepMenuOnHome(page, authorSteps[0]);
  await blockFromOpenMenu(page, author);
  await expectBlockedToast(page, author);

  await page.reload();
  await openFollowingTab(page);
  await expect(getStepCard(page, quotingStep)).toBeVisible();
  await expect(getQuoteOnCardOf(page, author)).toHaveCount(0);
  await expectNoStepsOf(page, authorSteps);

  // Not following would be enough to hide them above, but not here.
  await openFeedTab(page, homeTexts.tabs.forYou);
  await expect(getStepCard(page, quotingStep)).toBeVisible();
  // Only in this card: other tests' people with the same name can be quoted on this tab.
  await expect(getQuoteOnCardOf(getStepCard(page, quotingStep), author)).toHaveCount(0);
  await expectNoStepsOf(page, authorSteps);

  expect(await doesBlockExist(follower, author)).toBe(true);
  expect(await doesFollowExist(follower, author)).toBe(false);
});

test('Cancel in the block dialog changes nothing', async ({
  page,
  follower,
  author,
  authorSteps,
  quotingStep,
}) => {
  await signIn(page, follower);
  await openFollowingTab(page);
  await openStepMenuOnHome(page, authorSteps[0]);
  await page.getByTestId(feedTestIds.stepMenu.blockButton).click();
  const dialog = page.getByTestId(feedTestIds.blockPersonDialog);

  await dialog.getByTestId(testIds.common.cancelButton).click();

  await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId(feedTestIds.stepMenu.sheet)).toHaveCount(0);
  await expect(page.getByTestId(testIds.common.toast)).toHaveCount(0);
  await expect(getStepCard(page, authorSteps[0])).toBeVisible();
  await expect(getStepCard(page, authorSteps[1])).toBeVisible();
  await expect(getQuoteOnCardOf(getStepCard(page, quotingStep), author)).toBeVisible();
  expect(await doesBlockExist(follower, author)).toBe(false);
});

test.describe('after a block with the keyboard', () => {
  const blockWithKeyboard = async (page: Page, step: TestStep): Promise<void> => {
    const pressEnterOn = async (testId: string) => {
      await page.getByTestId(testId).focus();
      await page.keyboard.press('Enter');
    };
    await pressEnterOn(testIds.feed.moreButton(step.stepId));
    await pressEnterOn(feedTestIds.stepMenu.blockButton);
    await expect(page.getByTestId(feedTestIds.blockPersonDialog)).toBeVisible();
    await pressEnterOn(testIds.common.confirmButton);
    await expect(page.getByTestId(feedTestIds.blockPersonDialog)).toHaveCount(0);
  };

  test('the focus is on the next step’s menu button', async ({
    page,
    follower,
    authorSteps,
    quotingStep,
  }) => {
    await signIn(page, follower);
    await openFollowingTab(page);
    await expect(getStepCard(page, quotingStep)).toBeVisible();

    await blockWithKeyboard(page, authorSteps[0]);

    await expect(page.getByTestId(testIds.feed.moreButton(quotingStep.stepId))).toBeFocused();
  });

  test('the focus is on the feed’s tab when no step is left', async ({
    page,
    follower,
    authorSteps,
  }) => {
    await signIn(page, follower);
    await openFollowingTab(page);

    await blockWithKeyboard(page, authorSteps[0]);

    await expect(getFeedTab(page, homeTexts.tabs.following)).toBeFocused();
  });
});

test('a double press on Block saves it once', async ({ page, follower, author, authorSteps }) => {
  await signIn(page, follower);
  await openFollowingTab(page);
  await openStepMenuOnHome(page, authorSteps[0]);
  await page.getByTestId(feedTestIds.stepMenu.blockButton).click();
  const confirmButton = page
    .getByTestId(feedTestIds.blockPersonDialog)
    .getByTestId(testIds.common.confirmButton);
  const getSavesCount = countSaves(page, 'blocks');

  await pressTwiceAtOnce(confirmButton);

  await expectBlockedToast(page, author);
  await expect(confirmButton).toHaveCount(0);
  expect(getSavesCount()).toBe(1);
});

test('Block in step detail goes back to Home without that person', async ({
  page,
  follower,
  author,
  authorSteps,
  quotingStep,
}) => {
  await signIn(page, follower);
  await openFollowingTab(page);
  await openStepFromHome(page, authorSteps[0]);

  await page.getByTestId(feedTestIds.stepDetail.moreButton).click();
  await blockFromOpenMenu(page, author);

  await expectBlockedToast(page, author);
  await expect(page.getByTestId(feedTestIds.stepDetail.content)).toHaveCount(0);
  await expect(getStepCard(page, quotingStep)).toBeVisible();
  await expectNoStepsOf(page, authorSteps);
  await expect(getQuoteOnCardOf(page, author)).toHaveCount(0);
});

test('Block in a step that was opened from a link leads to Home', async ({
  page,
  follower,
  author,
  authorSteps,
}) => {
  await signIn(page, follower);
  await openStep(page, authorSteps[0]);

  await page.getByTestId(feedTestIds.stepDetail.moreButton).click();
  await blockFromOpenMenu(page, author);

  await expectBlockedToast(page, author);
  await expect(page.getByTestId(testIds.feed.feedList)).toBeVisible();
  await expect(page.getByTestId(feedTestIds.stepDetail.content)).toHaveCount(0);
});

test.describe('comments of a blocked person', () => {
  test.beforeEach(async ({ page, feedData, follower, author, friend, quotingStep }) => {
    await feedData.createComment(author, quotingStep, 'By the person to block');
    await feedData.createComment(friend, quotingStep, 'By the friend');
    await signIn(page, follower);
  });

  test('leave the open step at once, with the quote', async ({ page, author, quotingStep }) => {
    await openStep(page, quotingStep);
    await expect(page.getByText('By the person to block')).toBeVisible();

    // The quote leads to the person's own step, with this one still open behind it.
    await getQuoteOnCardOf(page.getByTestId(feedTestIds.stepDetail.content), author).click();
    await expect(page.getByTestId(feedTestIds.stepDetail.moreButton).last()).toBeVisible();
    await expect(page).not.toHaveURL(new RegExp(`${quotingStep.stepId}$`));
    await page.getByTestId(feedTestIds.stepDetail.moreButton).last().click();
    await blockFromOpenMenu(page, author);

    await expectBlockedToast(page, author);
    await expect(page).toHaveURL(new RegExp(`${quotingStep.stepId}$`));
    await expect(page.getByText('By the friend')).toBeVisible();
    await expect(page.getByText('By the person to block')).toHaveCount(0);
    await expect(
      getQuoteOnCardOf(page.getByTestId(feedTestIds.stepDetail.content), author),
    ).toHaveCount(0);
  });

  test('are not there when the step is opened later', async ({
    page,
    author,
    authorSteps,
    quotingStep,
  }) => {
    await openFollowingTab(page);
    await openStepMenuOnHome(page, authorSteps[0]);
    await blockFromOpenMenu(page, author);
    await expectBlockedToast(page, author);

    await openStepFromHome(page, quotingStep);

    await expect(page.getByText('By the friend')).toBeVisible();
    await expect(page.getByText('By the person to block')).toHaveCount(0);
    await expect(
      getQuoteOnCardOf(page.getByTestId(feedTestIds.stepDetail.content), author),
    ).toHaveCount(0);
  });
});

test.describe('when the server refuses a block', () => {
  test.use({ isConsoleErrorExpected: true });

  test('a toast says so and nothing changes', async ({
    page,
    follower,
    author,
    authorSteps,
    quotingStep,
  }) => {
    await signIn(page, follower);
    await openFollowingTab(page);
    await openStepMenuOnHome(page, authorSteps[0]);
    await refuseFirestoreWrites(page);

    await blockFromOpenMenu(page, author);

    await expectToast(page, withName(feedTexts.toasts.blockFailed, author));
    await expect(getStepCard(page, authorSteps[0])).toBeVisible();
    await expect(getStepCard(page, authorSteps[1])).toBeVisible();
    await expect(getQuoteOnCardOf(getStepCard(page, quotingStep), author)).toBeVisible();
    expect(await doesBlockExist(follower, author)).toBe(false);
    expect(await doesFollowExist(follower, author)).toBe(true);
  });
});
