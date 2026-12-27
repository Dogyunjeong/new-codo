import { discoverTestIds, searchTestIds } from '../../../src/components/discover/discoverTestIds';
import { testIds } from '../../../src/constants/testIds';
import { signIn } from '../helpers/signIn';
import { expect, test } from './support/discoverTest';
import { blockFirestore } from './support/firestoreNetwork';
import { openDiscover, openSearch, searchFor } from './support/screens';
import { seededJourneys } from './support/seedIds';
import { t } from './support/translate';

test('Discover shows an error without a connection, and loads after a retry', async ({ page }) => {
  await signIn(page);
  const unblockFirestore = await blockFirestore(page);
  await openDiscover(page);
  await expect(page.getByText(t('discover.errorTitle'))).toBeVisible();

  await unblockFirestore();
  await page.getByTestId(testIds.common.retryButton).click();

  await expect(page.getByTestId(discoverTestIds.journey(seededJourneys.sofiaRunning))).toBeVisible();
});

test('Search shows an error without a connection, and finds after a retry', async ({ page }) => {
  await signIn(page);
  await openSearch(page);
  const unblockFirestore = await blockFirestore(page);
  await searchFor(page, 'running');
  await expect(page.getByText(t('discover.search.errorTitle'))).toBeVisible();

  await unblockFirestore();
  // Discover, hidden behind Search, can have a retry button too.
  await page.getByTestId(testIds.common.retryButton).filter({ visible: true }).click();

  await expect(page.getByTestId(searchTestIds.journey(seededJourneys.sofiaRunning))).toBeVisible();
});
