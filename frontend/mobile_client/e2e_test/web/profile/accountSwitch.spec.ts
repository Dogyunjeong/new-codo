import { expect, test } from '@playwright/test';
import { editProfileTestIds } from '../../../src/components/profile/edit/editProfileTestIds';
import { settingsTestIds } from '../../../src/components/profile/settings/settingsTestIds';
import { profileViewTestIds } from '../../../src/components/profile/view/profileViewTestIds';
import { testIds } from '../../../src/constants/testIds';
import { signIn } from '../support/signIn';
import { readDocument } from '../support/storedDocuments';
import { createTestPerson, deleteTestPeople } from '../support/testPeople';
import { openEditProfile, openOwnProfile, saveProfile } from './helpers/profilePages';
import {
  chooseProfilePhoto,
  getShownPhoto,
  PHOTO_FILE,
  PHOTO_REQUESTS,
} from './helpers/profilePhoto';

test('a save that ends after logging in as someone else leaves them alone', async ({ page }) => {
  const firstPerson = await createTestPerson('First Person');
  const secondPerson = await createTestPerson('Second Person');

  try {
    await signIn(page, firstPerson);
    await openEditProfile(page);
    await page.getByTestId(editProfileTestIds.nameInput).fill('First Person Renamed');
    await chooseProfilePhoto(page, PHOTO_FILE);
    await expect(getShownPhoto(page)).toBeVisible();

    let letUploadThrough = () => {};
    const uploadMayPass = new Promise<void>((resolve) => {
      letUploadThrough = resolve;
    });
    await page.route(PHOTO_REQUESTS, async (route) => {
      await uploadMayPass;
      await route.continue();
    });
    await saveProfile(page);
    await page.getByTestId(editProfileTestIds.closeButton).click();

    // Everything within the app, because a new page load would end the running save.
    await page.getByTestId(settingsTestIds.logOutRow).click();
    await page.getByTestId(testIds.common.confirmButton).click();
    await page.getByTestId(testIds.auth.emailInput).fill(secondPerson.email);
    await page.getByTestId(testIds.auth.passwordInput).fill(secondPerson.password);
    await page.getByTestId(testIds.auth.loginButton).click();
    await openOwnProfile(page);
    await expect(page.getByTestId(profileViewTestIds.displayName)).toHaveText(
      secondPerson.displayName,
    );
    const secondProfile = await readDocument(`users/${secondPerson.userId}`);

    const uploadEnded = page.waitForResponse(
      (response) => PHOTO_REQUESTS.test(response.url()) && response.request().method() === 'GET',
    );
    letUploadThrough();
    await uploadEnded;
    // Long enough for a wrong write or message to arrive.
    await page.waitForTimeout(2000);

    await expect(page.getByTestId(testIds.common.toast)).toHaveCount(0);
    expect(await readDocument(`users/${secondPerson.userId}`)).toEqual(secondProfile);
    await expect(page.getByTestId(profileViewTestIds.displayName)).toHaveText(
      secondPerson.displayName,
    );
  } finally {
    // Also deletes the photo. The app can't: the upload ends when its owner is no longer signed in.
    await deleteTestPeople([firstPerson, secondPerson]);
  }
});
