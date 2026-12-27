import { discoverTestIds } from '../../../src/components/discover/discoverTestIds';
import { signIn } from '../helpers/signIn';
import { expect, test } from './support/discoverTest';
import { chooseCategory, openDiscover } from './support/screens';
import { seededJourneys, seededPeople, seededSteps } from './support/seedIds';
import { t } from './support/translate';

test.beforeEach(async ({ page }) => {
  await signIn(page);
  await openDiscover(page);
});

test('a category filters journeys, people and steps', async ({ page }) => {
  await expect(page.getByTestId(discoverTestIds.person(seededPeople.theo))).toBeVisible();

  await chooseCategory(page, 'health');

  await expect(page.getByTestId(discoverTestIds.categoryPill('health'))).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('heading', { name: t('discover.sections.recentSteps') })).toBeVisible();
  await expect(page.getByTestId(discoverTestIds.journey(seededJourneys.sofiaRunning))).toBeVisible();
  await expect(page.getByTestId(discoverTestIds.person(seededPeople.sofia))).toBeVisible();
  await expect(page.getByTestId(discoverTestIds.step(seededSteps.sofiaRiverPath))).toBeVisible();

  const otherCategoryTestIds = [
    discoverTestIds.journey(seededJourneys.theoSketches),
    discoverTestIds.person(seededPeople.theo),
    discoverTestIds.step(seededSteps.theoHeavyWeek),
  ];
  await Promise.all(
    otherCategoryTestIds.map((testId) => expect(page.getByTestId(testId)).toHaveCount(0)),
  );
});

test('a category with only own journeys shows the empty state', async ({ page }) => {
  await chooseCategory(page, 'healing');

  const emptyState = page.getByTestId(discoverTestIds.emptyState);
  await expect(emptyState).toContainText(
    t('discover.empty.title', { category: t('common.categories.healing') }),
  );
  await expect(emptyState).toContainText(t('discover.empty.message'));
});
