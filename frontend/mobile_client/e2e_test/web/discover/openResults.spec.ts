import { discoverTestIds, searchTestIds } from '../../../src/components/discover/discoverTestIds';
import { signIn } from '../helpers/signIn';
import { expect, test } from './support/discoverTest';
import { openDiscover, openSearch, openSearchTab, searchFor } from './support/screens';
import { seededJourneys, seededPeople, seededSteps } from './support/seedIds';

const discoverDestinations = [
  {
    name: 'a journey card',
    testId: discoverTestIds.journey(seededJourneys.sofiaRunning),
    path: `/journey/${seededJourneys.sofiaRunning}`,
  },
  {
    name: 'a person',
    testId: discoverTestIds.person(seededPeople.sofia),
    path: `/user/${seededPeople.sofia}`,
  },
  {
    name: 'a step',
    testId: discoverTestIds.step(seededSteps.sofiaRiverPath),
    path: `/step/${seededSteps.sofiaRiverPath}`,
  },
];

discoverDestinations.forEach(({ name, testId, path }) => {
  test(`${name} in Discover opens its own screen`, async ({ page }) => {
    await signIn(page);
    await openDiscover(page);

    await page.getByTestId(testId).click();

    await expect(page).toHaveURL(path);
  });
});

const searchDestinations = [
  {
    tab: 'journeys' as const,
    text: 'running',
    testId: searchTestIds.journey(seededJourneys.sofiaRunning),
    path: `/journey/${seededJourneys.sofiaRunning}`,
  },
  {
    tab: 'people' as const,
    text: 'sofia',
    testId: searchTestIds.person(seededPeople.sofia),
    path: `/user/${seededPeople.sofia}`,
  },
  {
    tab: 'steps' as const,
    text: '#running',
    testId: searchTestIds.step(seededSteps.sofiaRiverPath),
    path: `/step/${seededSteps.sofiaRiverPath}`,
  },
];

searchDestinations.forEach(({ tab, text, testId, path }) => {
  test(`a result under ${tab} in Search opens its own screen`, async ({ page }) => {
    await signIn(page);
    await openSearch(page);
    await searchFor(page, text);
    await openSearchTab(page, tab);

    await page.getByTestId(testId).click();

    await expect(page).toHaveURL(path);
  });
});
