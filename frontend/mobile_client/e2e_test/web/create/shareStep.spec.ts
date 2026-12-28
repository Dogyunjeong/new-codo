import { createTestIds } from '../../../src/components/create/createTestIds';
import {
  addLink,
  contentInput,
  shareButton,
  shareStep,
  signInAndOpenNewStep,
} from './helpers/newStepModal';
import { expect, test } from './helpers/newStepTest';
import { choosePhotos, PHOTO_PATHS } from './helpers/photos';
import { readDocument, readStepsOfUser } from './helpers/storedDocuments';
import { createTestJourney } from './helpers/testPerson';

test('a step with only text is saved, with its hashtags, and counted', async ({ page, person }) => {
  const journey = await createTestJourney(person, {
    title: 'Learning the cello',
    isPrivate: false,
  });
  await signInAndOpenNewStep(page, person);
  await expect(page.getByTestId(createTestIds.journeySelector)).toContainText(journey.title);
  await expect(shareButton(page)).toBeDisabled();

  const content = 'First clean scale today #Cello #smallwins and again #cello';
  await contentInput(page).fill(content);
  await expect(page.getByTestId(createTestIds.contentCounter)).toContainText(
    `${content.length}/500`,
  );
  await shareStep(page);

  await expect(page.getByText('Your step is shared')).toBeVisible();
  const steps = await readStepsOfUser(person.id);
  expect(steps).toHaveLength(1);
  expect(steps[0]).toMatchObject({
    content,
    journeyId: journey.id,
    hashtags: ['#cello', '#smallwins'],
    mediaFiles: [],
    moment: null,
    isMilestone: false,
  });
  expect(await readDocument(`journeys/${journey.id}`)).toMatchObject({ stepsCount: 1 });
  expect(await readDocument(`users/${person.id}`)).toMatchObject({ stepsCount: 1 });
});

test('text stops at 500 characters', async ({ page, person }) => {
  await createTestJourney(person, { title: 'Learning the cello' });
  await signInAndOpenNewStep(page, person);

  await contentInput(page).fill('a'.repeat(499));
  await contentInput(page).press('End');
  await contentInput(page).pressSequentially('bcd');

  await expect(contentInput(page)).toHaveValue(`${'a'.repeat(499)}b`);
  await expect(page.getByTestId(createTestIds.contentCounter)).toContainText('500/500');
});

test('a photo, a link, a moment and a milestone are saved, and the photo address loads', async ({
  page,
  person,
}) => {
  const journey = await createTestJourney(person, {
    title: 'Learning the cello',
    isPrivate: false,
  });
  await signInAndOpenNewStep(page, person);
  await contentInput(page).fill('Played for the neighbours');
  await choosePhotos(page, [PHOTO_PATHS[0]]);
  await expect(page.getByTestId(createTestIds.photo(0))).toBeVisible();
  await addLink(page, 'https://example.com/cello');
  await expect(page.getByTestId(createTestIds.linkRow)).toContainText('example.com');
  await page.getByTestId(createTestIds.momentOption('up')).click();
  await expect(page.getByTestId(createTestIds.happenedAtButton)).toContainText('Today');
  await page.getByTestId(createTestIds.milestoneSwitch).click();
  await shareStep(page);

  const steps = await readStepsOfUser(person.id);
  expect(steps).toHaveLength(1);
  expect(steps[0]).toMatchObject({
    journeyId: journey.id,
    linkUrl: 'https://example.com/cello',
    moment: 'up',
    isMilestone: true,
  });
  expect(steps[0].mediaFiles).toHaveLength(1);

  const photoResponse = await page.request.get(steps[0].mediaFiles[0].originalUrl);
  expect(photoResponse.status()).toBe(200);
  expect(photoResponse.headers()['content-type']).toMatch(/^image\//);
  const photoWidth = await page.evaluate(async (photoUrl) => {
    const image = new Image();
    image.src = photoUrl;
    await image.decode();
    return image.naturalWidth;
  }, steps[0].mediaFiles[0].originalUrl);
  expect(photoWidth).toBeGreaterThan(0);
});

test('a chosen moment can be switched off again', async ({ page, person }) => {
  await createTestJourney(person, { title: 'Learning the cello' });
  await signInAndOpenNewStep(page, person);
  await contentInput(page).fill('Neither up nor down');
  const downMoment = page.getByTestId(createTestIds.momentOption('down'));

  await downMoment.click();
  await expect(downMoment).toBeChecked();
  await expect(page.getByTestId(createTestIds.downMomentAnswer)).toBeVisible();
  await downMoment.click();
  await expect(downMoment).not.toBeChecked();
  await expect(page.getByTestId(createTestIds.downMomentAnswer)).toBeHidden();
  await shareStep(page);

  expect(await readStepsOfUser(person.id)).toMatchObject([{ moment: null }]);
});

test('a double tap on Share creates one step', async ({ page, person }) => {
  const journey = await createTestJourney(person, { title: 'Learning the cello' });
  await signInAndOpenNewStep(page, person);
  await contentInput(page).fill('Tapped twice');
  await expect(shareButton(page)).toBeEnabled();

  // Both taps arrive before React can draw the button as disabled.
  await shareButton(page).evaluate((button: HTMLElement) => {
    button.click();
    button.click();
  });

  await expect(contentInput(page)).toBeHidden();
  // A second save would still be on its way when the modal closes. Nothing on the
  // screen tells when it would be done, so this gives it time.
  await page.waitForTimeout(3000);
  expect(await readStepsOfUser(person.id)).toHaveLength(1);
  expect(await readDocument(`journeys/${journey.id}`)).toMatchObject({ stepsCount: 1 });
});
