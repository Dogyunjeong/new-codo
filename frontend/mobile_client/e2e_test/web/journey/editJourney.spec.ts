import type { Page } from '@playwright/test';
import { journeyTestIds } from '../../../src/components/journey/journeyTestIds';
import { testIds } from '../../../src/constants/testIds';
import { holdFirestoreWrites } from '../support/firestoreConnection';
import {
  deleteDocuments,
  readDocument,
  readStoredDocument,
  updateDocument,
} from '../support/storedDocuments';
import { createTestPerson, type TestPerson } from '../support/testPeople';
import {
  discardForm,
  signInAndOpenJourney,
  submitFormUntilTimeout,
} from './helpers/journeyScreens';
import { expect, LOST_CONNECTION_ERRORS, test } from './helpers/journeyTest';
import { createTestJourney, createTestStep, hoursAgo } from './helpers/testJourneys';

const signInAndOpenEditForm = async (
  page: Page,
  owner: TestPerson,
  journeyId: string,
): Promise<void> => {
  await signInAndOpenJourney(page, owner, journeyId);
  await page.getByTestId(journeyTestIds.detail.menuButton).click();
  await page.getByTestId(journeyTestIds.detail.menuEdit).click();
  await expect(page.getByTestId(journeyTestIds.form.titleInput)).toBeVisible();
};

test('the owner edits a journey and sees the changes on its page', async ({ page }) => {
  const owner = await createTestPerson('Edda Edit');
  const journey = await createTestJourney(owner, {
    title: 'First title',
    // Without a step the page does not show the category.
    steps: [createTestStep('The very first step', hoursAgo(3))],
  });
  await signInAndOpenEditForm(page, owner, journey.journeyId);
  const titleInput = page.getByTestId(journeyTestIds.form.titleInput);
  const submitButton = page.getByTestId(journeyTestIds.form.submitButton);

  await expect(titleInput).toHaveValue('First title');
  await expect(page.getByTestId(journeyTestIds.form.descriptionInput)).toHaveValue(
    journey.description,
  );
  await expect(page.getByTestId(journeyTestIds.form.categoryOption('learning'))).toBeChecked();
  await expect(page.getByTestId(journeyTestIds.form.publicOption)).toBeChecked();
  await expect(submitButton).toBeDisabled();

  await titleInput.fill('Second title');
  await page.getByTestId(journeyTestIds.form.categoryOption('career')).click();
  await submitButton.click();

  await expect(titleInput).toBeHidden();
  await expect(page.getByTestId(journeyTestIds.detail.title)).toHaveText('Second title');
  await expect(page.getByTestId(journeyTestIds.detail.facts)).toContainText('Career');

  await page.reload();
  await expect(page.getByTestId(journeyTestIds.detail.title)).toHaveText('Second title');
});

test('a journey can be taken out of its community', async ({ page }) => {
  const owner = await createTestPerson('Nora None');
  const journey = await createTestJourney(owner, { title: 'No longer a game' });
  const journeyPath = `journeys/${journey.journeyId}`;
  await updateDocument(journeyPath, { community: 'game' });
  await signInAndOpenEditForm(page, owner, journey.journeyId);
  await expect(page.getByTestId(journeyTestIds.form.communityOption('game'))).toBeChecked();

  await page.getByTestId(journeyTestIds.form.communityOption('none')).click();
  await page.getByTestId(journeyTestIds.form.submitButton).click();

  await expect(page.getByTestId(journeyTestIds.form.titleInput)).toBeHidden();
  expect((await readDocument(journeyPath))?.community).toBeNull();
});

test('a failed save keeps the changes in the form', async ({ page }) => {
  const owner = await createTestPerson('Frida Failure');
  const journey = await createTestJourney(owner, { title: 'Before the failure' });
  await signInAndOpenEditForm(page, owner, journey.journeyId);
  const titleInput = page.getByTestId(journeyTestIds.form.titleInput);
  await titleInput.fill('After the failure');

  // As when the journey was just deleted on another phone.
  await deleteDocuments([`journeys/${journey.journeyId}`]);
  await page.getByTestId(journeyTestIds.form.submitButton).click();

  await expect(page.getByTestId(testIds.common.toast)).toContainText('Couldn’t save your journey');
  await expect(titleInput).toHaveValue('After the failure');
});

test('closing asks before it discards the changes', async ({ page }) => {
  const owner = await createTestPerson('Dana Discard');
  const journey = await createTestJourney(owner, { title: 'Stays as it is' });
  await signInAndOpenEditForm(page, owner, journey.journeyId);
  const titleInput = page.getByTestId(journeyTestIds.form.titleInput);
  await titleInput.fill('Never saved');

  await page.getByTestId(journeyTestIds.form.closeButton).click();
  const discardDialog = page.getByTestId(testIds.common.confirmDialog);
  await expect(discardDialog).toContainText('Discard your changes?');
  await discardDialog.getByTestId(testIds.common.confirmButton).click();

  await expect(titleInput).toBeHidden();
  await page.reload();
  await expect(page.getByTestId(journeyTestIds.detail.title)).toHaveText('Stays as it is');
});

test.describe('when the connection is lost while a private journey is made public', () => {
  test.use({ allowedConsoleErrors: LOST_CONNECTION_ERRORS });

  /** Leaves the form open after the timeout, with the save still on its way. */
  const makePublicUntilTimeout = async (page: Page) => {
    const owner = await createTestPerson('Paula Private');
    const step = createTestStep('Only for me', hoursAgo(3));
    const journey = await createTestJourney(owner, {
      title: 'Kept to myself',
      isPrivate: true,
      steps: [step],
    });
    const paths = [`journeys/${journey.journeyId}`, `posts/${step.stepId}`];
    const getStates = () => Promise.all(paths.map(readStoredDocument));
    const statesBefore = await getStates();

    await signInAndOpenEditForm(page, owner, journey.journeyId);
    await page.clock.install();
    const releaseFirestoreWrites = await holdFirestoreWrites(page);
    await page.getByTestId(journeyTestIds.form.publicOption).click();
    await submitFormUntilTimeout(page);

    return {
      releaseFirestoreWrites,
      expectStoredAsPublic: () =>
        expect
          .poll(async () => (await getStates()).map((state) => state?.data.isPrivate))
          .toEqual([false, false]),
      /** Private again, not still: the late save has been there in between. */
      expectStoredAsPrivateAgain: () =>
        expect
          .poll(async () =>
            (await getStates()).map(
              (state, index) =>
                state?.data.isPrivate && state.updateTime !== statesBefore[index]?.updateTime,
            ),
          )
          .toEqual([true, true]),
    };
  };

  test('switching back to private is saved after the late save', async ({ page }) => {
    const { releaseFirestoreWrites, expectStoredAsPrivateAgain } =
      await makePublicUntilTimeout(page);
    const submitButton = page.getByTestId(journeyTestIds.form.submitButton);

    await page.getByTestId(journeyTestIds.form.privateOption).click();
    await expect(submitButton).toBeEnabled();
    await submitButton.click();
    releaseFirestoreWrites();

    await expect(page.getByTestId(journeyTestIds.form.titleInput)).toBeHidden();
    await expectStoredAsPrivateAgain();
  });

  test('discarding undoes the late save, and a new form waits for that', async ({ page }) => {
    const { releaseFirestoreWrites, expectStoredAsPrivateAgain } =
      await makePublicUntilTimeout(page);

    await page.getByTestId(journeyTestIds.form.privateOption).click();
    await discardForm(page);
    await page.getByTestId(journeyTestIds.detail.menuButton).click();
    // The late save has not arrived, so the journey is still private here.
    await expect(page.getByTestId(journeyTestIds.detail.menuShare)).toBeHidden();
    await page.getByTestId(journeyTestIds.detail.menuEdit).click();
    releaseFirestoreWrites();

    await expect(page.getByTestId(journeyTestIds.form.privateOption)).toBeChecked();
    await expectStoredAsPrivateAgain();
  });

  test('discarding also undoes a late save that arrived in the open form', async ({ page }) => {
    const { releaseFirestoreWrites, expectStoredAsPublic, expectStoredAsPrivateAgain } =
      await makePublicUntilTimeout(page);

    await page.getByTestId(journeyTestIds.form.privateOption).click();
    releaseFirestoreWrites();
    await expectStoredAsPublic();
    await expect(page.getByTestId(journeyTestIds.form.submitButton)).toBeEnabled();
    await discardForm(page);

    await expectStoredAsPrivateAgain();
  });
});
