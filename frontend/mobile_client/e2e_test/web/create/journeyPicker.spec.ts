import type { Page } from '@playwright/test';
import { createTestIds } from '../../../src/components/create/createTestIds';
import type { TestPerson } from '../support/testPeople';
import {
  contentInput,
  openNewStep,
  shareButton,
  shareStep,
  signInAndOpenNewStep,
} from './helpers/newStepModal';
import { expect, test } from './helpers/newStepTest';
import { readStepsOfUser } from './helpers/storedSteps';
import { createTestJourney } from './helpers/testJourneys';

/** The journey form belongs to another team, so the test saves the journey in its place. */
const createJourneyAndReturn = async (page: Page, person: TestPerson, title: string) => {
  await expect(page).toHaveURL(/\/journey-form/);
  await expect(contentInput(page)).toBeHidden();
  const journey = await createTestJourney(person, { title, createdMinutesAgo: 0 });
  await page.goBack();
  await expect(contentInput(page)).toBeVisible();
  return journey;
};

test('without a last used journey the newest one is chosen first', async ({ page, person }) => {
  await createTestJourney(person, { title: 'Allotment', createdMinutesAgo: 10 });
  await createTestJourney(person, { title: 'Learning the cello', createdMinutesAgo: 400 });

  await signInAndOpenNewStep(page, person);

  await expect(page.getByTestId(createTestIds.journeySelector)).toContainText('Allotment');
});

test('another journey can be picked, and is chosen first the next time', async ({
  page,
  person,
}) => {
  const quietJourney = await createTestJourney(person, {
    title: 'Allotment',
    createdMinutesAgo: 400,
  });
  await createTestJourney(person, {
    title: 'Learning the cello',
    createdMinutesAgo: 10,
    lastStepMinutesAgo: 5,
  });
  await signInAndOpenNewStep(page, person);
  const journeySelector = page.getByTestId(createTestIds.journeySelector);
  await expect(journeySelector).toContainText('Learning the cello');

  await journeySelector.click();
  await page.getByTestId(createTestIds.journeyOption(quietJourney.journeyId)).click();

  await expect(page.getByTestId(createTestIds.journeySheet)).toBeHidden();
  await expect(journeySelector).toContainText('Allotment');
  await contentInput(page).fill('Cleared the brambles');
  await shareStep(page);
  expect(await readStepsOfUser(person.userId)).toMatchObject([
    { journeyId: quietJourney.journeyId },
  ]);

  await openNewStep(page);
  await expect(journeySelector).toContainText('Allotment');
});

test('New Journey leads to the form and back, with the text kept and the journey chosen', async ({
  page,
  person,
}) => {
  await createTestJourney(person, { title: 'Learning the cello', lastStepMinutesAgo: 5 });
  await signInAndOpenNewStep(page, person);
  await contentInput(page).fill('This needs its own journey');
  await page.getByTestId(createTestIds.journeySelector).click();
  // Two taps must open the form once, or one step back would end on the form again.
  await page.getByTestId(createTestIds.newJourneyButton).evaluate((button: HTMLElement) => {
    button.click();
    button.click();
  });

  const newJourney = await createJourneyAndReturn(page, person, 'Sourdough');

  await expect(contentInput(page)).toHaveValue('This needs its own journey');
  await expect(page.getByTestId(createTestIds.journeySelector)).toContainText(newJourney.title);
});

test('a person without journeys is led to create the first one', async ({ page, person }) => {
  await signInAndOpenNewStep(page, person);
  await expect(page.getByTestId(createTestIds.createFirstJourneyButton)).toBeVisible();
  await contentInput(page).fill('My very first step');
  await expect(shareButton(page)).toBeDisabled();

  await page.getByTestId(createTestIds.createFirstJourneyButton).click();
  const firstJourney = await createJourneyAndReturn(page, person, 'Sourdough');

  await expect(page.getByTestId(createTestIds.journeySelector)).toContainText(firstJourney.title);
  await expect(contentInput(page)).toHaveValue('My very first step');
  await shareStep(page);
  expect(await readStepsOfUser(person.userId)).toMatchObject([
    { journeyId: firstJourney.journeyId },
  ]);
});
