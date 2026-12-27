import { journeyTestIds } from '../../../src/components/journey/journeyTestIds';
import { collectConsoleErrors } from '../helpers/consoleErrors';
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
