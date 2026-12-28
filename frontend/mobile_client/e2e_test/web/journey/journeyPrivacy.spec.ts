import { journeyLineTestIds } from '../../../src/components/journey/detail/line/journeyLineTestIds';
import { journeyTestIds } from '../../../src/components/journey/journeyTestIds';
import { stepVisibilityTestIds } from '../../../src/components/step-visibility/stepVisibilityTestIds';
import { testIds } from '../../../src/constants/testIds';
import { collectConsoleErrors } from '../helpers/consoleErrors';
import { getStoredState } from './helpers/firebaseEmulatorRequests';
import { cutFirestoreConnection, LOST_CONNECTION_ERRORS } from './helpers/firestoreConnection';
import { getJourneySteps, signInAndOpenJourney } from './helpers/journeyScreens';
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
  await expect(getJourneySteps(readerPage)).toContainText([step.content]);

  await signInAndOpenJourney(ownerPage, owner, journey.journeyId);
  await ownerPage.getByTestId(journeyTestIds.detail.menuButton).click();
  await ownerPage.getByTestId(journeyTestIds.detail.menuEdit).click();
  await ownerPage.getByTestId(journeyTestIds.form.privateOption).click();
  await ownerPage.getByTestId(journeyTestIds.form.submitButton).click();
  await expect(ownerPage.getByTestId(journeyTestIds.form.titleInput)).toBeHidden();
  await expect(getJourneySteps(ownerPage)).toContainText([step.content]);

  await readerPage.reload();
  await expect(readerPage.getByTestId(journeyTestIds.detail.notAvailable)).toContainText(
    'This journey isn’t available',
  );
  await expect(readerPage.getByText(journey.title)).toBeHidden();
  await expect(readerPage.getByText(step.content)).toBeHidden();
  expect(readerConsoleErrors).toEqual([]);
  await readerContext.close();
});

test('a step only its author can see is not there for anyone else', async ({
  page: ownerPage,
  browser,
}) => {
  const [owner, reader] = await Promise.all([
    createTestPerson('Pia Private'),
    createTestPerson('Vito Visitor'),
  ]);
  const publicStep = createTestStep('Everyone may read this', hoursAgo(50));
  const privateStep = createTestStep('This one is just for me', hoursAgo(30));
  const journey = await createTestJourney(owner, {
    title: 'Mostly public',
    steps: [publicStep, privateStep],
  });
  const stepMenuButton = ownerPage.getByTestId(
    journeyLineTestIds.stepMenuButton(privateStep.stepId),
  );

  await signInAndOpenJourney(ownerPage, owner, journey.journeyId);
  await stepMenuButton.click();
  await expect(ownerPage.getByTestId(journeyTestIds.detail.stepMenuShare)).toBeVisible();
  await ownerPage.getByTestId(journeyTestIds.detail.stepMenuAudience).click();
  await ownerPage.getByTestId(stepVisibilityTestIds.onlyYouOption).click();
  await expect(ownerPage.getByTestId(stepVisibilityTestIds.sheet)).toBeHidden();

  // The screen shows the change before the server has it.
  await expect
    .poll(async () => (await getStoredState(`posts/${privateStep.stepId}`)).isPrivate)
    .toBe(true);
  await expect(getJourneySteps(ownerPage)).toContainText([publicStep.content, privateStep.content]);
  await stepMenuButton.click();
  await expect(ownerPage.getByTestId(journeyTestIds.detail.stepMenuAudience)).toBeVisible();
  await expect(ownerPage.getByTestId(journeyTestIds.detail.stepMenuShare)).toBeHidden();

  const readerContext = await browser.newContext();
  const readerPage = await readerContext.newPage();
  const readerConsoleErrors = collectConsoleErrors(readerPage);
  await signInAndOpenJourney(readerPage, reader, journey.journeyId);
  await expect(getJourneySteps(readerPage)).toHaveCount(1);
  await expect(getJourneySteps(readerPage)).toContainText([publicStep.content]);
  await expect(readerPage.getByTestId(journeyTestIds.detail.facts)).toContainText('1 step since');
  await expect(readerPage.getByText(privateStep.content)).toBeHidden();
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
