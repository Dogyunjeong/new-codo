import { searchTestIds } from '../../../src/components/discover/discoverTestIds';
import { seededPeople } from '../support/seededPeople';
import { signIn } from '../support/signIn';
import { expect, test } from './helpers/discoverTest';
import { holdQueryFor } from './helpers/heldQuery';
import { recordAppearance } from './helpers/recordAppearance';
import { openSearch, openSearchTab, searchFor } from './helpers/screens';
import { createUniqueWord } from './helpers/testJourneys';
import { t } from './helpers/translate';

test.beforeEach(async ({ page }) => {
  await signIn(page);
  await openSearch(page);
});

test('clearing the text keeps the focus and goes back to the start', async ({ page }) => {
  const input = page.getByTestId(searchTestIds.input);
  await searchFor(page, 'sofia');

  await page.getByTestId(searchTestIds.clearButton).click();

  await expect(input).toHaveValue('');
  await expect(input).toBeFocused();
  await expect(page.getByTestId(searchTestIds.startState)).toBeVisible();
});

test('a late answer to an earlier text never shows', async ({ page }) => {
  const laterText = createUniqueWord();
  const earlierQuery = await holdQueryFor(page, 'sofia');
  const earlierResult = await recordAppearance(
    page,
    searchTestIds.person(seededPeople.sofia.userId),
  );

  await searchFor(page, 'sofia');
  await openSearchTab(page, 'people');
  await earlierQuery.isSent;
  await searchFor(page, laterText);
  earlierQuery.release();

  const emptyTitle = t('discover.search.empty.people.title', { query: laterText });
  await expect(page.getByTestId(searchTestIds.emptyState)).toContainText(emptyTitle);
  // Finding a person takes more round trips than finding nothing, so the
  // answer to the earlier text comes last. Give it time to arrive.
  await page.waitForTimeout(2000);
  await expect(page.getByTestId(searchTestIds.emptyState)).toContainText(emptyTitle);
  expect(await earlierResult.hasAppeared()).toBe(false);
});
