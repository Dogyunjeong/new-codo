import { discoverTestIds } from '../../../src/components/discover/discoverTestIds';
import { seededPeople } from '../support/seededPeople';
import { signIn } from '../support/signIn';
import { expect, test } from './helpers/discoverTest';
import { chooseCategory, openDiscover } from './helpers/screens';
import { seededJourneys, seededSteps } from './helpers/seededContent';
import { t } from './helpers/translate';

test.beforeEach(async ({ page }) => {
  await signIn(page);
  await openDiscover(page);
});

test('a category filters journeys, people and steps', async ({ page }) => {
  await expect(page.getByTestId(discoverTestIds.person(seededPeople.theo.userId))).toBeVisible();

  await chooseCategory(page, 'health');

  await expect(page.getByTestId(discoverTestIds.categoryPill('health'))).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(
    page.getByRole('heading', { name: t('discover.sections.recentSteps') }),
  ).toBeVisible();
  await expect(
    page.getByTestId(discoverTestIds.journey(seededJourneys.sofiaRunning)),
  ).toBeVisible();
  await expect(page.getByTestId(discoverTestIds.person(seededPeople.sofia.userId))).toBeVisible();
  await expect(page.getByTestId(discoverTestIds.step(seededSteps.sofiaRiverPath))).toBeVisible();

  const otherCategoryTestIds = [
    discoverTestIds.journey(seededJourneys.theoSketches),
    discoverTestIds.person(seededPeople.theo.userId),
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
