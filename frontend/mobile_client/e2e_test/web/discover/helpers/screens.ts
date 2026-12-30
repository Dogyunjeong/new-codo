import { expect, type Page } from '@playwright/test';
import type { JourneyCategory } from '@base/shared-types';
import {
  discoverTestIds,
  searchTestIds,
} from '../../../../src/components/discover/discoverTestIds';
import type { SearchTab } from '../../../../src/components/discover/discoverTypes';
import { testIds } from '../../../../src/constants/testIds';

/** Goes to Discover through the tab bar, as a person would. */
export const openDiscover = async (page: Page): Promise<void> => {
  await page.getByTestId(testIds.navigation.discoverTab).click();
  await expect(page.getByTestId(discoverTestIds.searchButton)).toBeVisible();
};

export const chooseCategory = (page: Page, category: JourneyCategory): Promise<void> =>
  page.getByTestId(discoverTestIds.categoryPill(category)).click();

export const openSearch = async (page: Page): Promise<void> => {
  await openDiscover(page);
  await page.getByTestId(discoverTestIds.searchButton).click();
  await expect(page.getByTestId(searchTestIds.input)).toBeFocused();
};

export const searchFor = (page: Page, text: string): Promise<void> =>
  page.getByTestId(searchTestIds.input).fill(text);

export const openSearchTab = (page: Page, tab: SearchTab): Promise<void> =>
  page.getByTestId(searchTestIds.tab(tab)).click();
