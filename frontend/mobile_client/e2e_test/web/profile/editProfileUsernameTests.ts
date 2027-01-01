import { expect, test, type Page } from '@playwright/test';
import { editProfileTestIds } from '../../../src/components/profile/edit/editProfileTestIds';
import { settingsTestIds } from '../../../src/components/profile/settings/settingsTestIds';
import { testIds } from '../../../src/constants/testIds';
import {
  FIRESTORE_COMMITS,
  FIRESTORE_LISTEN_REQUESTS,
  FIRESTORE_TRANSACTION_READS,
} from '../support/firestoreConnection';
import { seededPeople } from '../support/seededPeople';
import { openEditProfile, openOwnProfile, saveProfile } from './helpers/profilePages';
import {
  FREE_USERNAME,
  readMarcus,
  readUsernameOwnerId,
  removeMarcusName,
  reserveUsername,
} from './helpers/storedMarcus';

const TAKEN_MESSAGE = 'That username is taken. Try another one.';
const RESERVED_MESSAGE = 'This username can’t be used. Try another.';
const INVALID_MESSAGE = 'Use 3 to 30 letters, numbers or underscores.';
const HELP_MESSAGE = '3 to 30 letters, numbers or underscores';

const usernameInput = (page: Page) => page.getByTestId(editProfileTestIds.usernameInput);
const usernameError = (page: Page) => page.getByTestId(`${editProfileTestIds.usernameInput}-error`);
const saveButton = (page: Page) => page.getByTestId(editProfileTestIds.saveButton);

interface FirestoreWrite {
  update?: { name: string };
  delete?: string;
  /** Only checks that a document did not change; the app does so when it starts. */
  verify?: string;
}

/** The names of the documents that the page changes from now on. */
const collectWrittenDocuments = (page: Page): string[] => {
  const writtenDocuments: string[] = [];

  page.on('request', (request) => {
    if (request.method() === 'POST' && FIRESTORE_COMMITS.test(request.url())) {
      const { writes = [] } = request.postDataJSON() as { writes?: FirestoreWrite[] };
      const documentNames = writes.map((write) => write.update?.name ?? write.delete ?? '');
      writtenDocuments.push(...documentNames.filter(Boolean));
    }
  });

  return writtenDocuments;
};

const expectUsername = async (username: string) => {
  expect((await readMarcus()).username).toBe(username);
  expect(await readUsernameOwnerId(username)).toBe(seededPeople.marcus.userId);
};

/** Part of editProfile.spec.ts, because its tests change the same person and must take turns. */
export const describeUsernameChanges = () => {
  test('a new username shows on the profile and is still there after a reload', async ({
    page,
  }) => {
    await openOwnProfile(page);
    await expect(page.getByTestId(testIds.profile.username)).toHaveText('@marcusbell');
    await page.getByTestId(testIds.profile.editButton).click();
    await expect(page.getByText(HELP_MESSAGE, { exact: true })).toBeVisible();

    await usernameInput(page).fill(` @${FREE_USERNAME.toUpperCase()}`);
    await saveProfile(page);

    await expect(usernameInput(page)).toBeHidden();
    await expect(page.getByTestId(testIds.profile.username)).toHaveText(`@${FREE_USERNAME}`);
    await expectUsername(FREE_USERNAME);
    expect(await readUsernameOwnerId('marcusbell')).toBeNull();

    await page.goto('/edit-profile');
    await expect(usernameInput(page)).toHaveValue(FREE_USERNAME);
    await expect(page.getByTestId(editProfileTestIds.nameInput)).toHaveValue('Marcus Bell');
  });

  test('a taken username is reported when typing pauses', async ({ page }) => {
    await openEditProfile(page);

    await usernameInput(page).fill('Priya_Nair');
    await expect(usernameError(page)).toHaveText(TAKEN_MESSAGE);
    await expect(saveButton(page)).toBeDisabled();

    await usernameInput(page).fill(FREE_USERNAME);
    await expect(usernameError(page)).toHaveCount(0);
    await expect(saveButton(page)).toBeEnabled();
  });

  test('a username that was taken in the meantime changes nothing', async ({ page }) => {
    await openEditProfile(page);
    await page.getByTestId(editProfileTestIds.nameInput).fill('Marcus Bellamy');
    await usernameInput(page).fill(FREE_USERNAME);
    await reserveUsername(FREE_USERNAME, seededPeople.theo.userId);
    await saveProfile(page);

    await expect(usernameError(page)).toHaveText(TAKEN_MESSAGE);
    await expect(usernameInput(page)).toBeFocused();
    await expect(usernameInput(page)).toBeEditable();
    await expect(page.getByTestId(editProfileTestIds.nameInput)).toHaveValue('Marcus Bellamy');
    expect((await readMarcus()).displayName).toBe('Marcus Bell');
    await expectUsername('marcusbell');
    expect(await readUsernameOwnerId(FREE_USERNAME)).toBe(seededPeople.theo.userId);
  });

  test('a username refused after the screen was closed is still reported', async ({ page }) => {
    await openEditProfile(page);
    await usernameInput(page).fill(FREE_USERNAME);
    await reserveUsername(FREE_USERNAME, seededPeople.theo.userId);

    let continueSaving = () => {};
    const savingContinues = new Promise<void>((resolve) => {
      continueSaving = resolve;
    });
    await page.route(FIRESTORE_TRANSACTION_READS, async (route) => {
      await savingContinues;
      await route.continue();
    });
    await saveProfile(page);
    await page.getByTestId(editProfileTestIds.closeButton).click();
    await expect(usernameInput(page)).toBeHidden();
    continueSaving();

    await expect(page.getByTestId(testIds.common.toast)).toContainText(TAKEN_MESSAGE);
  });

  test('a reserved or invalid username is reported', async ({ page }) => {
    await openEditProfile(page);

    await usernameInput(page).fill('Admin');
    await expect(usernameError(page)).toHaveText(RESERVED_MESSAGE);
    await expect(saveButton(page)).toBeDisabled();

    await usernameInput(page).fill('marcus bell');
    await expect(usernameError(page)).toHaveText(INVALID_MESSAGE);
    await expect(saveButton(page)).toBeDisabled();

    await usernameInput(page).fill('');
    await expect(usernameError(page)).toHaveText(INVALID_MESSAGE);
    await expect(saveButton(page)).toBeDisabled();
  });

  test('my own username in other letters is no change', async ({ page }) => {
    const writtenDocuments = collectWrittenDocuments(page);
    await openEditProfile(page);

    await usernameInput(page).fill('priya_nair');
    await expect(usernameError(page)).toHaveText(TAKEN_MESSAGE);
    await usernameInput(page).fill('MarcusBell');
    await expect(usernameError(page)).toHaveCount(0);
    await saveProfile(page);

    await expect(usernameInput(page)).toBeHidden();
    await expect(page.getByTestId(testIds.common.confirmDialog)).toBeHidden();
    expect(writtenDocuments).toEqual([]);
  });

  test('an answer for an older username is ignored', async ({ page }) => {
    await openEditProfile(page);
    let answerOldCheck = () => {};
    const oldCheckIsAnswered = new Promise<void>((resolve) => {
      answerOldCheck = resolve;
    });
    await page.route(FIRESTORE_LISTEN_REQUESTS, async (route) => {
      await oldCheckIsAnswered;
      await route.continue();
    });

    const oldCheck = page.waitForRequest(
      (request) =>
        FIRESTORE_LISTEN_REQUESTS.test(request.url()) &&
        (request.postData() ?? '').includes('priya_nair'),
    );
    await usernameInput(page).fill('priya_nair');
    await oldCheck;
    await usernameInput(page).fill(FREE_USERNAME);
    answerOldCheck();

    // Long enough for both answers to arrive.
    await page.waitForTimeout(3000);
    await expect(usernameError(page)).toHaveCount(0);
    await expect(saveButton(page)).toBeEnabled();
  });

  test('someone without a name does not get their username stored as their name', async ({
    page,
  }) => {
    await removeMarcusName();
    await openOwnProfile(page);
    await page.getByTestId(testIds.profile.editButton).click();
    await expect(page.getByTestId(editProfileTestIds.nameInput)).toHaveValue('marcusbell');

    await page.getByTestId(editProfileTestIds.bioInput).fill('Writing code now.');
    await saveProfile(page);
    await expect(page.getByTestId(testIds.profile.bio)).toHaveText('Writing code now.');
    expect((await readMarcus()).displayName).toBeUndefined();

    await page.getByTestId(testIds.profile.editButton).click();
    await usernameInput(page).fill(FREE_USERNAME);
    await saveProfile(page);
    await expect(page.getByTestId(testIds.profile.username)).toHaveText(`@${FREE_USERNAME}`);
    await expect(page.getByRole('heading', { name: FREE_USERNAME, exact: true })).toBeVisible();
    expect((await readMarcus()).displayName).toBeUndefined();
  });

  test('changing only the name leaves the username alone', async ({ page }) => {
    const writtenDocuments = collectWrittenDocuments(page);
    await openEditProfile(page);
    await page.getByTestId(editProfileTestIds.nameInput).fill('Marcus Bellamy');
    await saveProfile(page);

    await expect(page.getByTestId(settingsTestIds.editProfileRow)).toBeVisible();
    expect((await readMarcus()).displayName).toBe('Marcus Bellamy');
    await expectUsername('marcusbell');
    expect(writtenDocuments).toEqual([expect.stringMatching(/\/users\/demoseed-marcus$/)]);
  });

  test('when only the username could be saved, Save again stores the rest', async ({ page }) => {
    const writtenDocuments = collectWrittenDocuments(page);
    await openEditProfile(page);
    await page.route(FIRESTORE_COMMITS, async (route) => {
      if (route.request().postData()?.includes('/usernames/')) {
        await route.continue();
        return;
      }

      await route.fulfill({
        status: 403,
        json: { error: { code: 403, message: 'Refused by the test', status: 'PERMISSION_DENIED' } },
      });
    });

    await page.getByTestId(editProfileTestIds.nameInput).fill('Marcus Bellamy');
    await usernameInput(page).fill(FREE_USERNAME);
    await saveProfile(page);

    await expect(page.getByTestId(testIds.common.toast)).toContainText(
      'Couldn’t save your changes',
    );
    await expect(page.getByTestId(editProfileTestIds.nameInput)).toHaveValue('Marcus Bellamy');
    await expect(usernameInput(page)).toHaveValue(FREE_USERNAME);
    await expect(usernameError(page)).toHaveCount(0);
    await expectUsername(FREE_USERNAME);
    expect((await readMarcus()).displayName).toBe('Marcus Bell');

    await page.unroute(FIRESTORE_COMMITS);
    writtenDocuments.length = 0;
    await saveProfile(page);

    await expect(page.getByTestId(settingsTestIds.editProfileRow)).toBeVisible();
    expect((await readMarcus()).displayName).toBe('Marcus Bellamy');
    await expectUsername(FREE_USERNAME);
    expect(writtenDocuments).toEqual([expect.stringMatching(/\/users\/demoseed-marcus$/)]);
  });
};
