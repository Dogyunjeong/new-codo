import { journeyTestIds } from '../../../src/components/journey/journeyTestIds';
import { myJourneysTestIds } from '../../../src/components/journey/myJourneysTestIds';
import { testIds } from '../../../src/constants/testIds';
import {
  cutFirestoreConnection,
  LOST_CONNECTION_ERRORS,
  restoreFirestoreConnection,
} from './helpers/firestoreConnection';
import { openMyJourneysTab, signInAndOpenMyJourneys } from './helpers/journeyScreens';
import { expect, test } from './helpers/journeyTest';
import { createTestJourney, createTestStep, hoursAgo } from './helpers/testJourneys';
import { createTestPerson } from './helpers/testPeople';
import { signIn } from '../helpers/signIn';

test('a new user sees an empty state that leads to the form', async ({ page }) => {
  const newUser = await createTestPerson('Nora New');

  await signInAndOpenMyJourneys(page, newUser);

  const emptyState = page.getByTestId(myJourneysTestIds.empty);
  await expect(emptyState).toContainText('No journeys yet');
  // The empty state has the only New Journey button.
  await expect(page.getByTestId(myJourneysTestIds.newJourneyButton)).toBeHidden();

  await page.getByTestId(`${myJourneysTestIds.empty}-action-button`).click();
  await expect(page.getByTestId(journeyTestIds.form.titleInput)).toBeVisible();
});

test('journeys are listed by their newest step, then those without steps', async ({ page }) => {
  const owner = await createTestPerson('Olga Order');
  await Promise.all([
    createTestJourney(owner, { title: 'Older empty journey', createdAt: hoursAgo(50) }),
    createTestJourney(owner, { title: 'Newer empty journey', createdAt: hoursAgo(1) }),
    createTestJourney(owner, {
      title: 'Journey with an old step',
      createdAt: hoursAgo(90),
      steps: [createTestStep('An old step', hoursAgo(80))],
    }),
    createTestJourney(owner, {
      title: 'Journey with a new step',
      createdAt: hoursAgo(100),
      steps: [
        createTestStep('The first step', hoursAgo(95)),
        createTestStep('A new step', hoursAgo(2)),
      ],
    }),
  ]);

  await signInAndOpenMyJourneys(page, owner);

  const journeyCards = page.getByTestId(new RegExp(`^${myJourneysTestIds.journeyCard('')}`));
  await expect(journeyCards).toHaveCount(4);
  await expect(journeyCards.nth(0)).toHaveAccessibleName(/Journey with a new step.*A new step/);
  await expect(journeyCards.nth(1)).toHaveAccessibleName(/Journey with an old step.*An old step/);
  await expect(journeyCards.nth(2)).toHaveAccessibleName(/Newer empty journey.*No steps yet/);
  await expect(journeyCards.nth(3)).toHaveAccessibleName(/Older empty journey.*No steps yet/);
});

test('a card opens its journey, and a private one says so', async ({ page }) => {
  const owner = await createTestPerson('Petra Private');
  const journey = await createTestJourney(owner, { title: 'Just for me', isPrivate: true });

  await signInAndOpenMyJourneys(page, owner);

  const journeyCard = page.getByTestId(myJourneysTestIds.journeyCard(journey.journeyId));
  await expect(journeyCard).toHaveAccessibleName(/Just for me, Only you can see it/);

  // The ring that adds a step lies on the card, so press beside it.
  await journeyCard.click({ position: { x: 24, y: 12 } });
  await expect(page).toHaveURL(new RegExp(`/journey/${journey.journeyId}$`));
  await expect(page.getByTestId(journeyTestIds.detail.title)).toHaveText(journey.title);
});

test.describe('without a connection', () => {
  test.use({ allowedConsoleErrors: LOST_CONNECTION_ERRORS });

  test('an error with a retry button shows, and the retry loads the journeys', async ({ page }) => {
    const owner = await createTestPerson('Rita Retry');
    const journey = await createTestJourney(owner, { title: 'Back again' });
    await signIn(page, owner);
    await cutFirestoreConnection(page);

    await page.goto('/journey');

    const errorState = page.getByTestId(myJourneysTestIds.error);
    await expect(errorState).toContainText('Couldn’t load your journeys');
    await expect(page.getByTestId(myJourneysTestIds.empty)).toBeHidden();

    await restoreFirestoreConnection(page);
    await errorState.getByTestId(testIds.common.retryButton).click();

    await expect(
      page.getByTestId(myJourneysTestIds.journeyCard(journey.journeyId)),
    ).toBeVisible();
    await expect(errorState).toBeHidden();
  });

  test('a failed refresh keeps the journeys on screen', async ({ page }) => {
    const owner = await createTestPerson('Kara Keeps');
    const journey = await createTestJourney(owner, { title: 'Still on screen' });
    await signInAndOpenMyJourneys(page, owner);
    const journeyCard = page.getByTestId(myJourneysTestIds.journeyCard(journey.journeyId));
    await expect(journeyCard).toBeVisible();

    await page.getByTestId(testIds.navigation.homeTab).click();
    await cutFirestoreConnection(page);
    await openMyJourneysTab(page);

    await expect(page.getByTestId(testIds.common.toast)).toContainText(
      'Couldn’t load your journeys',
    );
    await expect(journeyCard).toBeVisible();
  });
});
