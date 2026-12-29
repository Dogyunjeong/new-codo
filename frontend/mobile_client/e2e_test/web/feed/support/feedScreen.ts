import type { Locator, Page } from '@playwright/test';
import { feedTestIds } from '../../../../src/components/feed/feedTestIds';
import { testIds } from '../../../../src/constants/testIds';
import { common as commonTexts } from '../../../../src/i18n/locales/en/common';
import { feed as feedTexts } from '../../../../src/i18n/locales/en/feed';
import { expect } from './feedTest';
import type { TestPerson, TestStep } from './feedData';

export const getFeedTab = (page: Page, label: string): Locator =>
  page.getByTestId(testIds.feed.tabBar).getByRole('tab', { name: label, exact: true });

export const openFeedTab = async (page: Page, label: string): Promise<void> => {
  await getFeedTab(page, label).click();
  await expect(getFeedTab(page, label)).toHaveAttribute('aria-selected', 'true');
};

export const openFollowingTab = (page: Page): Promise<void> =>
  openFeedTab(page, feedTexts.tabs.following);

export const getStepCard = (page: Page, { stepId }: TestStep): Locator =>
  page.getByTestId(testIds.feed.postCard(stepId));

export const openStepMenuOnHome = async (page: Page, { stepId }: TestStep): Promise<void> => {
  await page.getByTestId(testIds.feed.moreButton(stepId)).click();
  await expect(page.getByTestId(feedTestIds.stepMenu.sheet)).toBeVisible();
};

/** What a step shows of the step by this person that inspired it. */
export const getQuoteOf = (container: Page | Locator, { displayName }: TestPerson): Locator =>
  container.getByText(commonTexts.stepLine.inspiredBy.replace('{{name}}', displayName), {
    exact: true,
  });

/** On a card of Home, which names the person by their username. */
export const getQuoteOnCardOf = (card: Page | Locator, { username }: TestPerson): Locator =>
  card.getByText(commonTexts.cards.inspiredBy.replace('{{username}}', username), { exact: true });

/** Opens the step by its address, as from a link. */
export const openStep = async (page: Page, { stepId, content }: TestStep): Promise<void> => {
  await page.goto(`/step/${stepId}`);
  await expect(page.getByTestId(feedTestIds.stepDetail.content)).toContainText(content);
};

/** Opens the step from its card on Home, so that going back leads to Home. */
export const openStepFromHome = async (page: Page, { stepId, content }: TestStep): Promise<void> => {
  await page.getByTestId(testIds.feed.commentButton(stepId)).click();
  await expect(page.getByTestId(feedTestIds.stepDetail.content)).toContainText(content);
};

/** Both presses reach the button before the app has drawn anything new. */
export const pressTwiceAtOnce = (button: Locator): Promise<void> =>
  button.evaluate((element: HTMLElement) => {
    element.click();
    element.click();
  });

/** Sheets and dialogs take a second to fade, so that a test can act while they do. */
export const slowDownFades = async (page: Page): Promise<void> => {
  await page.addStyleTag({ content: '* { animation-duration: 1s !important; }' });
};

export const goBackFromStep = (page: Page): Promise<void> =>
  page.getByTestId(`${feedTestIds.stepDetail.header}-back-button`).click();

export const expectToast = (page: Page, message: string): Promise<void> =>
  expect(page.getByTestId(testIds.common.toast)).toContainText(message);
