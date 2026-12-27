import { discoverTestIds, searchTestIds } from '../../../src/components/discover/discoverTestIds';
import { signIn } from '../helpers/signIn';
import { expect, test } from './support/discoverTest';
import { openSearch, openSearchTab, searchFor } from './support/screens';
import { seededJourneys, seededPeople, seededSteps } from './support/seedIds';
import { createUniqueWord } from './support/testPeople';
import { t } from './support/translate';

test.beforeEach(async ({ page }) => {
  await signIn(page);
  await openSearch(page);
});

test('search finds a person by name', async ({ page }) => {
  await searchFor(page, 'Sofia');
  await openSearchTab(page, 'people');

  await expect(page.getByTestId(searchTestIds.person(seededPeople.sofia))).toBeVisible();
});

test('search finds a journey by the start of its title', async ({ page }) => {
  await searchFor(page, 'running aga');

  await expect(page.getByTestId(searchTestIds.journey(seededJourneys.sofiaRunning))).toBeVisible();
});

test('a hashtag selects the Steps tab by itself', async ({ page }) => {
  await searchFor(page, '#running');

  await expect(page.getByTestId(searchTestIds.tab('steps'))).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.getByTestId(searchTestIds.step(seededSteps.sofiaRiverPath))).toBeVisible();
});

test('text that is no longer a hashtag goes back to the tab from before', async ({ page }) => {
  await searchFor(page, 'Sofia');
  await openSearchTab(page, 'people');
  await searchFor(page, '#running');
  await expect(page.getByTestId(searchTestIds.step(seededSteps.sofiaRiverPath))).toBeVisible();

  await searchFor(page, 'Sofia');

  await expect(page.getByTestId(searchTestIds.person(seededPeople.sofia))).toBeVisible();
});

test('the own profile appears without a Follow button', async ({ page }) => {
  await searchFor(page, 'jamie');
  await openSearchTab(page, 'people');

  await expect(page.getByTestId(searchTestIds.person(seededPeople.jamie))).toContainText(
    t('discover.personLineYou', { username: 'jamiepark' }),
  );
  await expect(page.getByTestId(searchTestIds.followButton(seededPeople.jamie))).toHaveCount(0);
});

test('every tab names the text that found nothing', async ({ page }) => {
  const query = createUniqueWord();
  const emptyState = page.getByTestId(searchTestIds.emptyState);

  await searchFor(page, query);
  await expect(emptyState).toContainText(t('discover.search.empty.journeys.title', { query }));

  await openSearchTab(page, 'people');
  await expect(emptyState).toContainText(t('discover.search.empty.people.title', { query }));

  await openSearchTab(page, 'steps');
  await expect(emptyState).toContainText(t('discover.search.empty.steps.title', { query }));
});

test('a category suggestion opens Discover with that category', async ({ page }) => {
  await page.getByTestId(searchTestIds.categoryPill('health')).click();

  await expect(page.getByTestId(discoverTestIds.categoryPill('health'))).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByTestId(discoverTestIds.journey(seededJourneys.sofiaRunning))).toBeVisible();
  await expect(page.getByTestId(discoverTestIds.person(seededPeople.theo))).toHaveCount(0);
});
