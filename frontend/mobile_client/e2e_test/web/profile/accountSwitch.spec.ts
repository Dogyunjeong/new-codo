import { expect, test } from '@playwright/test';
import { editProfileTestIds } from '../../../src/components/profile/edit/editProfileTestIds';
import { settingsTestIds } from '../../../src/components/profile/settings/settingsTestIds';
import { profileViewTestIds } from '../../../src/components/profile/view/profileViewTestIds';
import { testIds } from '../../../src/constants/testIds';
import { signIn } from '../helpers/signIn';
import { openEditProfile, save } from './editProfilePage';
import { createNewPerson, deleteNewPerson, openOwnProfile, readDocument } from './profileViewData';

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

test('a save that ends after logging in as someone else leaves them alone', async ({
  page,
  request,
}) => {
  const firstPerson = await createNewPerson(request);
  const secondPerson = await createNewPerson(request);

  try {
    await signIn(page, firstPerson.credentials);
    await openEditProfile(page);
    await page.getByTestId(editProfileTestIds.nameInput).fill('First Person');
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
    const secondName = await page.getByTestId(profileViewTestIds.displayName).innerText();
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
    await expect(page.getByTestId(profileViewTestIds.displayName)).toHaveText(secondName);
  } finally {
    await Promise.all(
      [firstPerson, secondPerson].map((person) => deleteNewPerson(request, person)),
    );
  }
});
