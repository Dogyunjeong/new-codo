import { writeFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { editProfileTestIds } from '../../../src/components/profile/edit/editProfileTestIds';
import { settingsTestIds } from '../../../src/components/profile/settings/settingsTestIds';
import { testIds } from '../../../src/constants/testIds';
import { collectConsoleErrors } from '../support/consoleErrors';
import { cutFirestoreOff } from '../support/firestoreConnection';
import type { DocumentData } from '../support/firestoreValues';
import { seededPeople } from '../support/seededPeople';
import { signIn } from '../support/signIn';
import { describeUsernameChanges } from './editProfileUsernameTests';
import { openEditProfile, saveProfile } from './helpers/profilePages';
import {
  chooseProfilePhoto,
  getShownPhoto,
  PHOTO_FILE,
  PHOTO_REQUESTS,
} from './helpers/profilePhoto';
import { readMarcus, readMarcusPhotoUrl, restoreMarcus } from './helpers/storedMarcus';

const close = (page: Page) => page.getByTestId(editProfileTestIds.closeButton).click();

// Every test edits the same person, so they take turns.
test.describe.configure({ mode: 'serial' });

let originalMarcus: DocumentData;

test.beforeAll(async () => {
  originalMarcus = await readMarcus();
});

test.beforeEach(async ({ page }) => {
  await restoreMarcus(originalMarcus);
  await signIn(page, seededPeople.marcus);
});

test.afterAll(async () => {
  await restoreMarcus(originalMarcus);
});

test('an edited name, bio and tags are still there after a reload', async ({ page }) => {
  const consoleErrors = collectConsoleErrors(page);
  await openEditProfile(page);

  await expect(page.getByTestId(editProfileTestIds.usernameInput)).toHaveValue('marcusbell');
  await page.getByTestId(editProfileTestIds.nameInput).fill('  Marcus Bellamy ');
  await page.getByTestId(editProfileTestIds.bioInput).fill('Writing code and\nloving it.');
  await page.getByTestId(editProfileTestIds.removeTagButton('learning')).click();
  await page.getByTestId(editProfileTestIds.tagInput).fill('Late starts');
  await page.getByTestId(editProfileTestIds.tagInput).press('Enter');
  await saveProfile(page);

  await expect(page.getByTestId(editProfileTestIds.nameInput)).toBeHidden();
  await expect(page.getByTestId(settingsTestIds.editProfileRow)).toBeVisible();
  expect((await readMarcus()).displayName).toBe('Marcus Bellamy');

  await page.goto('/edit-profile');
  await expect(page.getByTestId(editProfileTestIds.nameInput)).toHaveValue('Marcus Bellamy');
  await expect(page.getByTestId(editProfileTestIds.bioInput)).toHaveValue(
    'Writing code and\nloving it.',
  );
  await expect(page.getByTestId(editProfileTestIds.removeTagButton('career'))).toBeVisible();
  await expect(page.getByTestId(editProfileTestIds.removeTagButton('Late starts'))).toBeVisible();
  await expect(page.getByTestId(editProfileTestIds.removeTagButton('learning'))).toHaveCount(0);
  expect(consoleErrors).toEqual([]);
});

test('a chosen photo shows right away and is stored without hidden data', async ({
  page,
  request,
}) => {
  await openEditProfile(page);
  const originalPhotoUrl = await readMarcusPhotoUrl();

  // Bytes after the end of a PNG are ignored, so the picture still opens.
  const hiddenData = Buffer.from('GPS 52.52, 13.405');
  await chooseProfilePhoto(page, {
    ...PHOTO_FILE,
    buffer: Buffer.concat([PHOTO_FILE.buffer, hiddenData]),
  });
  await expect(getShownPhoto(page)).toHaveAttribute('src', /^data:image\/png/);
  expect(await readMarcusPhotoUrl()).toBe(originalPhotoUrl);
  await saveProfile(page);
  await expect(page.getByTestId(editProfileTestIds.nameInput)).toBeHidden();

  const newPhotoUrl = await readMarcusPhotoUrl();
  expect(newPhotoUrl).not.toBe(originalPhotoUrl);
  const storedPhoto = await request.get(newPhotoUrl);
  expect(storedPhoto.headers()['content-type']).toBe('image/png');
  expect((await storedPhoto.body()).includes(hiddenData)).toBe(false);

  await page.goto('/edit-profile');
  await expect(getShownPhoto(page)).toHaveAttribute('src', newPhotoUrl);
});

test('a file that is not a photo is refused', async ({ page }) => {
  await openEditProfile(page);
  const photoBefore = await getShownPhoto(page).getAttribute('src');

  await chooseProfilePhoto(page, {
    name: 'notes.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('not a photo'),
  });

  await expect(page.getByTestId(testIds.common.toast)).toContainText('Couldn’t open that photo');
  await expect(getShownPhoto(page)).toHaveAttribute('src', photoBefore ?? '');
});

test('a photo over the storage limit is refused', async ({ page }, testInfo) => {
  const largePhotoPath = testInfo.outputPath('large.png');
  // Bytes after the end of a PNG are ignored, so the picture still opens.
  await writeFile(
    largePhotoPath,
    Buffer.concat([PHOTO_FILE.buffer, Buffer.alloc(10 * 1024 * 1024)]),
  );
  await openEditProfile(page);

  // Reading 10 MB can keep a busy machine longer than the toast stays, so watch for it first.
  await Promise.all([
    expect(page.getByTestId(testIds.common.toast)).toContainText('under 10 MB', {
      timeout: 60_000,
    }),
    chooseProfilePhoto(page, largePhotoPath),
  ]);
});

test('an empty name or a bio over the limit turns Save off and says why', async ({ page }) => {
  await openEditProfile(page);
  const saveButton = page.getByTestId(editProfileTestIds.saveButton);

  await page.getByTestId(editProfileTestIds.nameInput).fill('   ');
  await expect(page.getByTestId(`${editProfileTestIds.nameInput}-error`)).toHaveText(
    'Enter your name.',
  );
  await expect(saveButton).toBeDisabled();

  await page.getByTestId(editProfileTestIds.nameInput).fill('Marcus Bell');
  await expect(saveButton).toBeEnabled();

  await page.getByTestId(editProfileTestIds.bioInput).fill('a'.repeat(151));
  await expect(page.getByTestId(`${editProfileTestIds.bioInput}-error`)).toHaveText(
    'Your bio is 1 character too long.',
  );
  await expect(page.getByText('151/150')).toBeVisible();
  await expect(saveButton).toBeDisabled();

  await page.getByTestId(editProfileTestIds.bioInput).fill('a'.repeat(150));
  await expect(saveButton).toBeEnabled();
});

test('tags are limited to five, 30 characters each and no duplicates', async ({ page }) => {
  await openEditProfile(page);
  const tagInput = page.getByTestId(editProfileTestIds.tagInput);
  const addButton = page.getByTestId(editProfileTestIds.addTagButton);

  // "Career" is already there under its stored key.
  await tagInput.fill('CAREER');
  await addButton.click();
  await expect(tagInput).toHaveValue('');
  await expect(page.getByText('2/5')).toBeVisible();

  await tagInput.pressSequentially('x'.repeat(31));
  await expect(tagInput).toHaveValue('x'.repeat(30));
  await addButton.click();
  await tagInput.fill('Health');
  await addButton.click();
  await expect(page.getByTestId(editProfileTestIds.removeTagButton('health'))).toBeVisible();
  await tagInput.fill('Writing');
  await addButton.click();

  await expect(page.getByText('5/5')).toBeVisible();
  await expect(tagInput).not.toBeEditable();
  await expect(addButton).toBeDisabled();

  await page.getByTestId(editProfileTestIds.removeTagButton('Writing')).click();
  await expect(tagInput).toBeEditable();
});

test('closing with changes asks first', async ({ page }) => {
  await openEditProfile(page);
  const nameInput = page.getByTestId(editProfileTestIds.nameInput);
  const discardDialog = page.getByTestId(testIds.common.confirmDialog);

  await nameInput.fill('Marcus Bellini');
  await close(page);
  await expect(discardDialog).toBeVisible();
  await page.getByTestId(testIds.common.cancelButton).click();
  await expect(discardDialog).toBeHidden();
  await expect(nameInput).toHaveValue('Marcus Bellini');

  await close(page);
  await page.getByTestId(testIds.common.confirmButton).click();
  await expect(nameInput).toBeHidden();

  await page.getByTestId(settingsTestIds.editProfileRow).click();
  await expect(nameInput).toHaveValue('Marcus Bell');
  await close(page);
  await expect(discardDialog).toBeHidden();
  await expect(nameInput).toBeHidden();
});

test('a profile that could not be loaded can be tried again', async ({ page }) => {
  const reconnect = await cutFirestoreOff(page);
  await page.goto('/edit-profile');

  // Firestore itself tries for about 10 seconds before it gives up.
  await expect(page.getByTestId(testIds.common.errorView)).toBeVisible({ timeout: 40_000 });
  await expect(page.getByTestId(editProfileTestIds.saveButton)).toHaveCount(0);

  await reconnect();
  await page.getByTestId(testIds.common.retryButton).click();
  await expect(page.getByTestId(editProfileTestIds.nameInput)).toHaveValue('Marcus Bell');
});

test('a failed save says so and keeps what was typed', async ({ page }) => {
  await openEditProfile(page);
  const nameInput = page.getByTestId(editProfileTestIds.nameInput);
  await chooseProfilePhoto(page, PHOTO_FILE);
  await expect(getShownPhoto(page)).toHaveAttribute('src', /^data:image\/png/);
  await nameInput.fill('Marcus Bellweather');

  let refuseUpload = () => {};
  const uploadIsRefused = new Promise<void>((resolve) => {
    refuseUpload = resolve;
  });
  await page.route(PHOTO_REQUESTS, async (route) => {
    await uploadIsRefused;
    await route.fulfill({
      status: 403,
      json: { error: { code: 403, message: 'Permission denied.' } },
    });
  });
  await saveProfile(page);

  await expect(page.getByTestId(editProfileTestIds.saveButton)).toHaveText('Saving…');
  await expect(page.getByTestId(editProfileTestIds.saveButton)).toBeDisabled();
  await expect(nameInput).not.toBeEditable();

  refuseUpload();
  await expect(page.getByTestId(testIds.common.toast)).toContainText('Couldn’t save your changes');
  await expect(nameInput).toHaveValue('Marcus Bellweather');
  await expect(nameInput).toBeEditable();
  await expect(getShownPhoto(page)).toHaveAttribute('src', /^data:image\/png/);
  expect((await readMarcus()).displayName).toBe('Marcus Bell');

  await page.unroute(PHOTO_REQUESTS);
  await saveProfile(page);
  await expect(nameInput).toBeHidden();
  expect((await readMarcus()).displayName).toBe('Marcus Bellweather');
});

test.describe('username', describeUsernameChanges);
