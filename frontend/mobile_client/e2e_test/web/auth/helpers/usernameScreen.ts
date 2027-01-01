import { expect, type Page } from '@playwright/test';
import { authTestIds } from '../../../../src/components/auth/authTestIds';
import { testIds } from '../../../../src/constants/testIds';

/** Three lower-case words joined with underscores, such as @brave_little_comet. */
const SUGGESTION_PATTERN = /@([a-z]+_[a-z]+_[a-z]+)/;

/** Waits for a finished suggestion and returns it without the @. */
export const readSuggestedUsername = async (page: Page): Promise<string> => {
  const suggestion = page.getByTestId(authTestIds.usernameSuggestion);

  await expect(suggestion).toContainText(SUGGESTION_PATTERN);
  const [, username = ''] = (await suggestion.innerText()).match(SUGGESTION_PATTERN) ?? [];
  return username;
};

export const waitForOtherSuggestion = async (page: Page, username: string): Promise<string> => {
  await expect(page.getByTestId(authTestIds.usernameSuggestion)).not.toContainText(`@${username}`);
  return readSuggestedUsername(page);
};

export const pressUseThisUsername = (page: Page): Promise<void> =>
  page.getByTestId(authTestIds.useUsernameButton).click();

export const typeOwnUsername = async (page: Page, username: string): Promise<void> => {
  await page.getByTestId(authTestIds.typeOwnUsernameButton).click();
  await page.getByTestId(authTestIds.usernameInput).fill(username);
};

export const expectUsernameScreen = async (page: Page): Promise<void> => {
  await expect(page.getByTestId(authTestIds.useUsernameButton)).toBeVisible();
  await expect(page.getByTestId(testIds.navigation.homeTab)).toHaveCount(0);
};

export const expectHomeWithoutUsernameScreen = async (page: Page): Promise<void> => {
  await expect(page.getByTestId(testIds.navigation.homeTab)).toBeVisible();
  await expect(page.getByTestId(authTestIds.useUsernameButton)).toHaveCount(0);
};
