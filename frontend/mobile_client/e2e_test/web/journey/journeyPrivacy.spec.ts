import { journeyTestIds } from '../../../src/components/journey/journeyTestIds';
import { testIds } from '../../../src/constants/testIds';
import { collectConsoleErrors } from '../helpers/consoleErrors';
import { cutFirestoreConnection, LOST_CONNECTION_ERRORS } from './helpers/firestoreConnection';
import { getTimelineSteps, signInAndOpenJourney } from './helpers/journeyScreens';
import { expect, test } from './helpers/journeyTest';
import { createTestJourney, createTestStep, hoursAgo } from './helpers/testJourneys';
import { createTestPerson } from './helpers/testPeople';

test('a journey switched to private disappears for another signed-in user', async ({
  page: ownerPage,
  browser,
}) => {
  const [owner, reader] = await Promise.all([
    createTestPerson('Hilda Hidden'),
    createTestPerson('Ravi Reader'),
  ]);
  const step = createTestStep('Not for everyone any more', hoursAgo(3));
  const journey = await createTestJourney(owner, { title: 'Public so far', steps: [step] });
  const readerContext = await browser.newContext();
  const readerPage = await readerContext.newPage();
  const readerConsoleErrors = collectConsoleErrors(readerPage);
  await signInAndOpenJourney(readerPage, reader, journey.journeyId);
  await expect(readerPage.getByTestId(journeyTestIds.detail.title)).toHaveText(journey.title);
  await expect(getTimelineSteps(readerPage)).toContainText([step.content]);

  await signInAndOpenJourney(ownerPage, owner, journey.journeyId);
  await ownerPage.getByTestId(journeyTestIds.detail.menuButton).click();
  await ownerPage.getByTestId(journeyTestIds.detail.menuEdit).click();
  await ownerPage.getByTestId(journeyTestIds.form.privateOption).click();
  await ownerPage.getByTestId(journeyTestIds.form.submitButton).click();
  await expect(ownerPage.getByTestId(journeyTestIds.form.titleInput)).toBeHidden();
  await expect(getTimelineSteps(ownerPage)).toContainText([step.content]);

  await readerPage.reload();
  await expect(readerPage.getByTestId(journeyTestIds.detail.notAvailable)).toContainText(
    'This journey isn’t available',
  );
  await expect(readerPage.getByText(journey.title)).toBeHidden();
  await expect(readerPage.getByText(step.content)).toBeHidden();
  expect(readerConsoleErrors).toEqual([]);
  await readerContext.close();
});

test.describe('without a connection', () => {
  test.use({ allowedConsoleErrors: LOST_CONNECTION_ERRORS });

  test('a journey that can’t be reloaded says so and can’t be shared', async ({ page }) => {
    const owner = await createTestPerson('Oda Outdated');
    const journey = await createTestJourney(owner, { title: 'Maybe private by now' });
    await signInAndOpenJourney(page, owner, journey.journeyId);
    await page.getByTestId(journeyTestIds.detail.menuButton).click();
    await expect(page.getByTestId(journeyTestIds.detail.menuShare)).toBeVisible();
    await page.getByTestId(journeyTestIds.detail.menuEdit).click();
    await expect(page.getByTestId(journeyTestIds.form.titleInput)).toHaveValue(journey.title);

    await cutFirestoreConnection(page);
    await page.getByTestId(journeyTestIds.form.closeButton).click();

    // Firestore takes a while to notice that a connection it had is gone.
    await expect(page.getByTestId(testIds.common.toast)).toContainText('Couldn’t refresh', {
      timeout: 40_000,
    });
    await page.getByTestId(journeyTestIds.detail.menuButton).click();
    await expect(page.getByTestId(journeyTestIds.detail.menuEdit)).toBeVisible();
    await expect(page.getByTestId(journeyTestIds.detail.menuShare)).toBeHidden();
  });
});
