import { expect, test, type APIRequestContext } from '@playwright/test';
import { editProfileTestIds } from '../../../src/components/profile/edit/editProfileTestIds';
import { settingsTestIds } from '../../../src/components/profile/settings/settingsTestIds';
import { profileViewTestIds } from '../../../src/components/profile/view/profileViewTestIds';
import { testIds } from '../../../src/constants/testIds';
import { signIn } from '../helpers/signIn';
import { createTestPerson, deleteTestPeople, type TestPerson } from './blockingPeople';
import { openEditProfile, save } from './editProfilePage';
import { openOwnProfile, readDocument } from './profileViewData';

const PHOTO_UPLOAD_URL = /:9799\/v0\/b\//;

const PHOTO_FILE = {
  name: 'portrait.png',
  mimeType: 'image/png',
  // One red pixel
  buffer: Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
    'base64',
  ),
};

const PHOTOS_URL = 'http://127.0.0.1:9799/v0/b/demo-ziririt.appspot.com/o';

/** The emulator skips the security rules for this token. */
const EMULATOR_OWNER_HEADERS = { Authorization: 'Bearer owner' };

/** The app can't do it: the upload ends when its owner is no longer signed in. */
const deleteUploadedPhotos = async (request: APIRequestContext, { userId }: TestPerson) => {
  const response = await request.get(PHOTOS_URL, {
    headers: EMULATOR_OWNER_HEADERS,
    params: { prefix: `media/${userId}/` },
  });
  expect(response.ok()).toBe(true);
  const { items } = (await response.json()) as { items: { name: string }[] };

  await Promise.all(
    items.map(({ name }) =>
      request.delete(`${PHOTOS_URL}/${encodeURIComponent(name)}`, {
        headers: EMULATOR_OWNER_HEADERS,
      }),
    ),
  );
};

test('a save that ends after logging in as someone else leaves them alone', async ({
  page,
  request,
}) => {
  const firstPerson = await createTestPerson(request, 'First Person');
  const secondPerson = await createTestPerson(request, 'Second Person');

  try {
    await signIn(page, firstPerson.credentials);
    await openEditProfile(page);
    await page.getByTestId(editProfileTestIds.nameInput).fill('First Person Renamed');
    await page.getByTestId(editProfileTestIds.changePhotoButton).click();
    const fileChooserPromise = page.waitForEvent('filechooser');
    await page.getByTestId(editProfileTestIds.photoSourceButton('gallery')).click();
    await (await fileChooserPromise).setFiles(PHOTO_FILE);
    await expect(page.getByTestId(editProfileTestIds.photo).locator('img')).toBeVisible();

    let letUploadThrough = () => {};
    const uploadMayPass = new Promise<void>((resolve) => {
      letUploadThrough = resolve;
    });
    await page.route(PHOTO_UPLOAD_URL, async (route) => {
      await uploadMayPass;
      await route.continue();
    });
    await save(page);
    await page.getByTestId(editProfileTestIds.closeButton).click();

    // Everything within the app, because a new page load would end the running save.
    await page.getByTestId(settingsTestIds.logOutRow).click();
    await page.getByTestId(testIds.common.confirmButton).click();
    await page.getByTestId(testIds.auth.emailInput).fill(secondPerson.credentials.email);
    await page.getByTestId(testIds.auth.passwordInput).fill(secondPerson.credentials.password);
    await page.getByTestId(testIds.auth.loginButton).click();
    await openOwnProfile(page);
    await expect(page.getByTestId(profileViewTestIds.displayName)).toHaveText(secondPerson.name);
    const secondProfile = await readDocument(request, `users/${secondPerson.userId}`);

    const uploadEnded = page.waitForResponse(
      (response) =>
        PHOTO_UPLOAD_URL.test(response.url()) && response.request().method() === 'GET',
    );
    letUploadThrough();
    await uploadEnded;
    // Long enough for a wrong write or message to arrive.
    await page.waitForTimeout(2000);

    await expect(page.getByTestId(testIds.common.toast)).toHaveCount(0);
    expect(await readDocument(request, `users/${secondPerson.userId}`)).toEqual(secondProfile);
    await expect(page.getByTestId(profileViewTestIds.displayName)).toHaveText(secondPerson.name);
  } finally {
    await deleteUploadedPhotos(request, firstPerson);
    await deleteTestPeople(request, [firstPerson, secondPerson]);
  }
});
