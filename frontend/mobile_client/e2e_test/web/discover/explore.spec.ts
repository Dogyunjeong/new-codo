import { discoverTestIds } from '../../../src/components/discover/discoverTestIds';
import { signIn } from '../helpers/signIn';
import { expect, test } from './support/discoverTest';
import { openDiscover } from './support/screens';
import { seededJourneys, seededPeople, seededSteps } from './support/seedIds';
import { t } from './support/translate';

test.beforeEach(async ({ page }) => {
  await signIn(page);
  await openDiscover(page);
});

test('Discover shows journeys, people and steps of others', async ({ page }) => {
  const sectionTitles = [
    t('discover.sections.journeys'),
    t('discover.sections.people'),
    t('discover.sections.popularSteps'),
  ];

  await Promise.all(
    sectionTitles.map((name) => expect(page.getByRole('heading', { name })).toBeVisible()),
  );
  await expect(page.getByTestId(discoverTestIds.journey(seededJourneys.sofiaRunning))).toBeVisible();
  await expect(page.getByTestId(discoverTestIds.person(seededPeople.sofia))).toBeVisible();
  await expect(page.getByTestId(discoverTestIds.person(seededPeople.theo))).toBeVisible();
  await expect(page.getByTestId(discoverTestIds.step(seededSteps.sofiaRiverPath))).toBeAttached();
});

test('Discover leaves out own content and people already followed', async ({ page }) => {
  await expect(page.getByTestId(discoverTestIds.person(seededPeople.sofia))).toBeVisible();

  const absentTestIds = [
    discoverTestIds.journey(seededJourneys.jamiePottery),
    discoverTestIds.step(seededSteps.jamieFirstMug),
    discoverTestIds.person(seededPeople.jamie),
    discoverTestIds.person(seededPeople.priya),
    discoverTestIds.person(seededPeople.marcus),
  ];
  await Promise.all(
    absentTestIds.map((testId) => expect(page.getByTestId(testId)).toHaveCount(0)),
  );
});
