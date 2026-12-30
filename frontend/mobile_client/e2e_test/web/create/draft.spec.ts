import { createTestIds } from '../../../src/components/create/createTestIds';
import { testIds } from '../../../src/constants/testIds';
import {
  addLink,
  contentInput,
  expectNewStepClosed,
  openNewStep,
  shareStep,
  signInAndOpenNewStep,
} from './helpers/newStepModal';
import { expect, test } from './helpers/newStepTest';
import { choosePhotos, PHOTO_PATHS } from './helpers/photos';
import { readStepsOfUser } from './helpers/storedSteps';
import { createTestJourney } from './helpers/testJourneys';

test('closing an empty step does not ask anything', async ({ page, person }) => {
  await createTestJourney(person, { title: 'Learning the cello' });
  await signInAndOpenNewStep(page, person);

  await page.getByTestId(createTestIds.closeButton).click();

  await expectNewStepClosed(page);
  await expect(page.getByTestId(createTestIds.leaveDialog)).toBeHidden();
});

test('a kept draft returns, also after the app restarts, and is gone once shared', async ({
  page,
  person,
}) => {
  await createTestJourney(person, { title: 'Learning the cello', lastStepMinutesAgo: 5 });
  const olderJourney = await createTestJourney(person, {
    title: 'Allotment',
    lastStepMinutesAgo: 90,
  });
  await signInAndOpenNewStep(page, person);
  await page.getByTestId(createTestIds.journeySelector).click();
  await page.getByTestId(createTestIds.journeyOption(olderJourney.journeyId)).click();
  await contentInput(page).fill('Half a thought');
  await choosePhotos(page, [PHOTO_PATHS[0]]);
  await expect(page.getByTestId(createTestIds.photo(0))).toBeVisible();
  await addLink(page, 'https://example.com/half');
  await page.getByTestId(createTestIds.momentOption('down')).click();

  await page.getByTestId(createTestIds.closeButton).click();
  await page.getByTestId(createTestIds.keepDraftButton).click();
  await expectNewStepClosed(page);
  await page.reload();
  await expect(page.getByTestId(testIds.navigation.homeTab)).toBeVisible();
  await openNewStep(page);

  await expect(contentInput(page)).toHaveValue('Half a thought');
  await expect(page.getByTestId(createTestIds.photo(0))).toBeVisible();
  await expect(page.getByTestId(createTestIds.linkRow)).toContainText('example.com');
  await expect(page.getByTestId(createTestIds.momentOption('down'))).toBeChecked();
  await expect(page.getByTestId(createTestIds.journeySelector)).toContainText(olderJourney.title);

  await shareStep(page);
  expect(await readStepsOfUser(person.userId)).toMatchObject([
    { content: 'Half a thought', journeyId: olderJourney.journeyId },
  ]);
  await openNewStep(page);
  await expect(contentInput(page)).toHaveValue('');
});

test('a discarded step does not return', async ({ page, person }) => {
  await createTestJourney(person, { title: 'Learning the cello' });
  await signInAndOpenNewStep(page, person);
  await contentInput(page).fill('Never mind');

  await page.getByTestId(createTestIds.closeButton).click();
  await page.getByTestId(createTestIds.discardButton).click();
  await expectNewStepClosed(page);
  await openNewStep(page);

  await expect(contentInput(page)).toHaveValue('');
});

test('Keep Writing goes back to the step', async ({ page, person }) => {
  await createTestJourney(person, { title: 'Learning the cello' });
  await signInAndOpenNewStep(page, person);
  await contentInput(page).fill('Not done yet');

  await page.getByTestId(createTestIds.closeButton).click();
  await page.getByTestId(createTestIds.keepEditingButton).click();

  await expect(page.getByTestId(createTestIds.leaveDialog)).toBeHidden();
  await expect(contentInput(page)).toHaveValue('Not done yet');
});
