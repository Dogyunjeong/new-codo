import { discoverTestIds, searchTestIds } from '../../../src/components/discover/discoverTestIds';
import { testIds } from '../../../src/constants/testIds';
import { cutFirestoreOff } from '../support/firestoreConnection';
import { signIn } from '../support/signIn';
import { expect, test } from './helpers/discoverTest';
import { chooseCategory, openDiscover, openSearch, searchFor } from './helpers/screens';
import { seededJourneys } from './helpers/seededContent';
import { t } from './helpers/translate';

test('Discover shows an error without a connection, and loads after a retry', async ({ page }) => {
  await signIn(page);
  const reconnect = await cutFirestoreOff(page);
  await openDiscover(page);
  // Firestore itself tries for about 10 seconds before it gives up.
  await expect(page.getByText(t('discover.errorTitle'))).toBeVisible({ timeout: 40_000 });

  await reconnect();
  // Home, behind Discover, can have a retry button too.
  await page.getByTestId(testIds.common.errorView).getByTestId(testIds.common.retryButton).click();
  // Under All, journeys of other tests can take every place.
  await chooseCategory(page, 'health');

  await expect(
    page.getByTestId(discoverTestIds.journey(seededJourneys.sofiaRunning)),
  ).toBeVisible();
});

test('Search shows an error without a connection, and finds after a retry', async ({ page }) => {
  await signIn(page);
  await openSearch(page);
  const reconnect = await cutFirestoreOff(page);
  await searchFor(page, 'running');
  // Firestore itself tries for about 10 seconds before it gives up.
  await expect(page.getByText(t('discover.search.errorTitle'))).toBeVisible({ timeout: 40_000 });

  await reconnect();
  // Discover, hidden behind Search, can have a retry button too.
  await page.getByTestId(testIds.common.retryButton).filter({ visible: true }).click();

  await expect(page.getByTestId(searchTestIds.journey(seededJourneys.sofiaRunning))).toBeVisible();
});
