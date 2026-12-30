import { discoverTestIds } from '../../../src/components/discover/discoverTestIds';
import { seededPeople } from '../support/seededPeople';
import { signIn } from '../support/signIn';
import { expect, test } from './helpers/discoverTest';
import { openDiscover } from './helpers/screens';
import { seededJourneys, seededSteps } from './helpers/seededContent';
import { t } from './helpers/translate';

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
  await expect(
    page.getByTestId(discoverTestIds.journey(seededJourneys.sofiaRunning)),
  ).toBeVisible();
  await expect(page.getByTestId(discoverTestIds.person(seededPeople.sofia.userId))).toBeVisible();
  await expect(page.getByTestId(discoverTestIds.person(seededPeople.theo.userId))).toBeVisible();
  await expect(page.getByTestId(discoverTestIds.step(seededSteps.sofiaRiverPath))).toBeAttached();
});

test('Discover leaves out own content and people already followed', async ({ page }) => {
  await expect(page.getByTestId(discoverTestIds.person(seededPeople.sofia.userId))).toBeVisible();

  const absentTestIds = [
    discoverTestIds.journey(seededJourneys.jamiePottery),
    discoverTestIds.step(seededSteps.jamieFirstMug),
    discoverTestIds.person(seededPeople.jamie.userId),
    discoverTestIds.person(seededPeople.priya.userId),
    discoverTestIds.person(seededPeople.marcus.userId),
  ];
  await Promise.all(absentTestIds.map((testId) => expect(page.getByTestId(testId)).toHaveCount(0)));
});
