import { journeyStepsTestIds } from '../../../src/components/journey/detail/steps/journeyStepsTestIds';
import { journeyTestIds } from '../../../src/components/journey/journeyTestIds';
import { myJourneysTestIds } from '../../../src/components/journey/myJourneysTestIds';
import { testIds } from '../../../src/constants/testIds';
import { holdFirestoreWrites } from '../support/firestoreConnection';
import {
  deleteDocuments,
  findDocumentsOfUser,
  readDocument,
  readStoredDocument,
} from '../support/storedDocuments';
import { createTestPerson, writeProfile } from '../support/testPeople';
import {
  discardForm,
  signInAndOpenNewJourneyForm,
  submitFormUntilTimeout,
} from './helpers/journeyScreens';
import { expect, LOST_CONNECTION_ERRORS, test } from './helpers/journeyTest';

test('a journey can be created once it has a title and a category', async ({ page }) => {
  const owner = await createTestPerson('Cleo Create');
  await signInAndOpenNewJourneyForm(page, owner);
  const submitButton = page.getByTestId(journeyTestIds.form.submitButton);

  await expect(submitButton).toBeDisabled();
  await page.getByTestId(journeyTestIds.form.titleInput).fill('Learning to swim');
  await expect(submitButton).toBeDisabled();
  await page.getByTestId(journeyTestIds.form.categoryOption('health')).click();
  await page.getByTestId(journeyTestIds.form.descriptionInput).fill('Twenty lanes by summer.');
  await submitButton.click();

  await expect(page).toHaveURL(/\/journey\/[^/]+$/);
  await expect(page.getByTestId(journeyTestIds.detail.title)).toHaveText('Learning to swim');
  const detailScreen = page.getByTestId(journeyTestIds.detail.screen);
  await expect(detailScreen).toContainText('Twenty lanes by summer.');
  await expect(page.getByTestId(journeyStepsTestIds.noSteps)).toBeVisible();
  // A journey without steps does not show its category.
  const { pathname } = new URL(page.url());
  const journeyId = pathname.replace('/journey/', '');
  expect((await readDocument(`journeys/${journeyId}`))?.category).toBe('health');
});

test('a journey can be created in a community', async ({ page }) => {
  const owner = await createTestPerson('Cora Community');
  await signInAndOpenNewJourneyForm(page, owner);
  const gameOption = page.getByTestId(journeyTestIds.form.communityOption('game'));
  await expect(page.getByTestId(journeyTestIds.form.communityOption('none'))).toBeChecked();

  await page.getByTestId(journeyTestIds.form.titleInput).fill('Beating the last boss');
  await page.getByTestId(journeyTestIds.form.categoryOption('other')).click();
  await gameOption.click();
  await expect(gameOption).toBeChecked();
  await page.getByTestId(journeyTestIds.form.submitButton).click();

  await expect(page.getByTestId(journeyTestIds.detail.title)).toHaveText('Beating the last boss');
  const { pathname } = new URL(page.url());
  const journeyId = pathname.replace('/journey/', '');
  expect((await readDocument(`journeys/${journeyId}`))?.community).toBe('game');
});

test('two quick taps on Create make one journey', async ({ page }) => {
  const owner = await createTestPerson('Dora Double');
  await signInAndOpenNewJourneyForm(page, owner);
  await page.getByTestId(journeyTestIds.form.titleInput).fill('Only once');
  await page.getByTestId(journeyTestIds.form.categoryOption('learning')).click();

  // Both presses arrive before the button can render as disabled.
  await page.getByTestId(journeyTestIds.form.submitButton).evaluate((button: HTMLElement) => {
    button.click();
    button.click();
  });

  await expect(page.getByTestId(journeyTestIds.detail.title)).toHaveText('Only once');
  await page.goto('/journey');
  const journeyCards = page.getByTestId(new RegExp(`^${myJourneysTestIds.journeyCard('')}`));
  await expect(journeyCards).toHaveCount(1);
  expect(await findDocumentsOfUser('journeys', owner.userId)).toHaveLength(1);
});

test.describe('when the server refuses the save', () => {
  // The browser logs the refusal itself.
  test.use({ allowedConsoleErrors: /status of 40[034] .*documents:commit/ });

  test('a failed save keeps what was typed, and trying again saves it', async ({ page }) => {
    const owner = await createTestPerson('Fay Failure');
    await signInAndOpenNewJourneyForm(page, owner);
    const titleInput = page.getByTestId(journeyTestIds.form.titleInput);
    const descriptionInput = page.getByTestId(journeyTestIds.form.descriptionInput);
    const categoryOption = page.getByTestId(journeyTestIds.form.categoryOption('creativity'));
    const privateOption = page.getByTestId(journeyTestIds.form.privateOption);
    await titleInput.fill('Oil painting');
    await descriptionInput.fill('One small canvas a week.');
    await categoryOption.click();
    await privateOption.click();

    // Creating a journey also raises the count on the profile, so without a
    // profile the server refuses the whole save.
    await deleteDocuments([`users/${owner.userId}`]);
    await page.getByTestId(journeyTestIds.form.submitButton).click();

    const toast = page.getByTestId(testIds.common.toast);
    await expect(toast).toContainText('Couldn’t create your journey');
    await expect(titleInput).toHaveValue('Oil painting');
    await expect(descriptionInput).toHaveValue('One small canvas a week.');
    await expect(categoryOption).toBeChecked();
    await expect(privateOption).toBeChecked();
    expect(await findDocumentsOfUser('journeys', owner.userId)).toHaveLength(0);

    await writeProfile(owner);
    // The toast with its own Try Again button may be gone by now; Create stays.
    await page.getByTestId(journeyTestIds.form.submitButton).click();
    await expect(page.getByTestId(journeyTestIds.detail.title)).toHaveText('Oil painting');
    expect(await findDocumentsOfUser('journeys', owner.userId)).toHaveLength(1);
  });
});

test('closing asks before it discards what was typed', async ({ page }) => {
  const owner = await createTestPerson('Dina Discard');
  await signInAndOpenNewJourneyForm(page, owner);
  const titleInput = page.getByTestId(journeyTestIds.form.titleInput);
  const closeButton = page.getByTestId(journeyTestIds.form.closeButton);
  const discardDialog = page.getByTestId(testIds.common.confirmDialog);
  await titleInput.fill('Maybe not');

  await closeButton.click();
  await expect(discardDialog).toContainText('Discard this journey?');
  await discardDialog.getByTestId(testIds.common.cancelButton).click();
  await expect(discardDialog).toBeHidden();
  await expect(titleInput).toHaveValue('Maybe not');

  await closeButton.click();
  await discardDialog.getByTestId(testIds.common.confirmButton).click();
  await expect(titleInput).toBeHidden();
  await expect(page.getByTestId(myJourneysTestIds.empty)).toBeVisible();
  expect(await findDocumentsOfUser('journeys', owner.userId)).toHaveLength(0);
});

test('an untouched form closes without a question', async ({ page }) => {
  const owner = await createTestPerson('Una Untouched');
  await signInAndOpenNewJourneyForm(page, owner);

  await page.getByTestId(journeyTestIds.form.closeButton).click();

  await expect(page.getByTestId(myJourneysTestIds.empty)).toBeVisible();
  await expect(page.getByTestId(testIds.common.confirmDialog)).toBeHidden();
});

test('a title over the limit is kept, explained and not saved', async ({ page }) => {
  const owner = await createTestPerson('Lola Long');
  await signInAndOpenNewJourneyForm(page, owner);
  const titleInput = page.getByTestId(journeyTestIds.form.titleInput);
  const submitButton = page.getByTestId(journeyTestIds.form.submitButton);
  const tooLongMessage = page.getByText('Use 100 characters or fewer.');
  await page.getByTestId(journeyTestIds.form.categoryOption('other')).click();

  await titleInput.fill('x'.repeat(101));
  await expect(tooLongMessage).toBeVisible();
  await expect(titleInput).toHaveValue('x'.repeat(101));
  await expect(submitButton).toBeDisabled();

  await titleInput.fill('x'.repeat(100));
  await expect(tooLongMessage).toBeHidden();
  await expect(submitButton).toBeEnabled();
});

test.describe('when the connection is lost during the save', () => {
  test.use({ allowedConsoleErrors: LOST_CONNECTION_ERRORS });

  [1, 2].forEach((savesCount) => {
    test(`a discarded journey does not stay, saves tried: ${savesCount}`, async ({ page }) => {
      const owner = await createTestPerson('Lena Late');
      await signInAndOpenNewJourneyForm(page, owner);
      await page.getByTestId(journeyTestIds.form.titleInput).fill('Changed my mind');
      await page.getByTestId(journeyTestIds.form.categoryOption('other')).click();
      const profileBefore = await readStoredDocument(`users/${owner.userId}`);
      await page.clock.install();
      const releaseFirestoreWrites = await holdFirestoreWrites(page);

      await submitFormUntilTimeout(page);

      if (savesCount === 2) {
        await submitFormUntilTimeout(page);
      }

      await discardForm(page);
      releaseFirestoreWrites();

      // The late save also changes the profile, which shows that it has arrived.
      await expect
        .poll(async () => {
          const profile = await readStoredDocument(`users/${owner.userId}`);
          return profile?.updateTime !== profileBefore?.updateTime;
        })
        .toBe(true);
      await expect.poll(() => findDocumentsOfUser('journeys', owner.userId)).toEqual([]);
    });
  });

  test('a late save finishes the form that is still open', async ({ page }) => {
    const owner = await createTestPerson('Otto Open');
    await signInAndOpenNewJourneyForm(page, owner);
    await page.getByTestId(journeyTestIds.form.titleInput).fill('Worth waiting for');
    await page.getByTestId(journeyTestIds.form.categoryOption('other')).click();
    await page.clock.install();
    const releaseFirestoreWrites = await holdFirestoreWrites(page);

    await submitFormUntilTimeout(page);
    releaseFirestoreWrites();

    await expect(page.getByTestId(journeyTestIds.detail.title)).toHaveText('Worth waiting for');
    expect(await findDocumentsOfUser('journeys', owner.userId)).toHaveLength(1);
  });
});
