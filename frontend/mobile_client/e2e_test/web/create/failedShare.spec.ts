import { createTestIds } from '../../../src/components/create/createTestIds';
import { allowSaving, BLOCKED_SAVING_ERRORS, blockSaving } from './helpers/blockedSaving';
import { storageEmulator } from './helpers/emulatorRequests';
import {
  addLink,
  contentInput,
  expectNewStepClosed,
  shareButton,
  signInAndOpenNewStep,
} from './helpers/newStepModal';
import { expect, test } from './helpers/newStepTest';
import { choosePhotos, PHOTO_PATHS } from './helpers/photos';
import { readStepsOfUser } from './helpers/storedDocuments';
import { createTestJourney } from './helpers/testPerson';

test('a failed share keeps everything, and Try Again saves it once', async ({
  page,
  person,
  expectedConsoleErrors,
}) => {
  expectedConsoleErrors.push(...BLOCKED_SAVING_ERRORS);
  const journey = await createTestJourney(person, { title: 'Learning the cello' });
  await signInAndOpenNewStep(page, person);
  await contentInput(page).fill('Written on the train');
  await choosePhotos(page, [PHOTO_PATHS[0]]);
  await expect(page.getByTestId(createTestIds.photo(0))).toBeVisible();
  await addLink(page, 'https://example.com/train');
  await page.getByTestId(createTestIds.momentOption('up')).click();

  await blockSaving(page);
  await shareButton(page).click();
  // Firestore tries a blocked save several times before it gives up.
  await expect(page.getByTestId(createTestIds.shareError)).toBeVisible({ timeout: 60_000 });

  await expect(contentInput(page)).toHaveValue('Written on the train');
  await expect(page.getByTestId(createTestIds.photo(0))).toBeVisible();
  await expect(page.getByTestId(createTestIds.linkRow)).toBeVisible();
  await expect(page.getByTestId(createTestIds.momentOption('up'))).toBeChecked();
  await expect(page.getByTestId(createTestIds.journeySelector)).toContainText(journey.title);
  await expect(shareButton(page)).toBeEnabled();
  expect(await readStepsOfUser(person.id)).toEqual([]);

  await allowSaving(page);
  await page.getByTestId(createTestIds.shareErrorRetryButton).click();
  await expectNewStepClosed(page);

  expect(await readStepsOfUser(person.id)).toMatchObject([
    { content: 'Written on the train', linkUrl: 'https://example.com/train', moment: 'up' },
  ]);
  // The photo of the failed share must not stay behind unused.
  expect(await storageEmulator.listFileNames(`media/${person.id}/`)).toHaveLength(1);
});

test('while sharing, everything is locked and the title stays in place', async ({
  page,
  person,
  expectedConsoleErrors,
}) => {
  expectedConsoleErrors.push(...BLOCKED_SAVING_ERRORS);
  await createTestJourney(person, { title: 'Learning the cello' });
  await signInAndOpenNewStep(page, person);
  await contentInput(page).fill('Written on the train');
  await expect(shareButton(page)).toBeEnabled();
  const title = page.getByRole('heading', { name: 'First Step', exact: true });
  const titleBeforeSharing = await title.boundingBox();

  // A blocked save is tried several times, which leaves time to look.
  await blockSaving(page);
  await shareButton(page).click();

  await expect(shareButton(page)).toContainText('Sharing…');
  await expect(shareButton(page)).toBeDisabled();
  await expect(page.getByTestId(createTestIds.closeButton)).toBeDisabled();
  await expect(page.getByTestId(createTestIds.galleryButton)).toBeDisabled();
  await expect(contentInput(page)).not.toBeEditable();
  expect(await title.boundingBox()).toEqual(titleBeforeSharing);
});
