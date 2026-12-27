import type { Page } from '@playwright/test';
import { journeyTestIds } from '../../../src/components/journey/journeyTestIds';
import { testIds } from '../../../src/constants/testIds';
import { deleteDocument } from './helpers/firebaseEmulatorRequests';
import { signInAndOpenJourney } from './helpers/journeyScreens';
import { expect, test } from './helpers/journeyTest';
import { createTestJourney } from './helpers/testJourneys';
import { createTestPerson, type TestPerson } from './helpers/testPeople';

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
  const journey = await createTestJourney(owner, { title: 'First title' });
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
  await expect(page.getByTestId(journeyTestIds.detail.screen)).toContainText('Career');

  await page.reload();
  await expect(page.getByTestId(journeyTestIds.detail.title)).toHaveText('Second title');
});

test('a failed save keeps the changes in the form', async ({ page }) => {
  const owner = await createTestPerson('Frida Failure');
  const journey = await createTestJourney(owner, { title: 'Before the failure' });
  await signInAndOpenEditForm(page, owner, journey.journeyId);
  const titleInput = page.getByTestId(journeyTestIds.form.titleInput);
  await titleInput.fill('After the failure');

  // As when the journey was just deleted on another phone.
  await deleteDocument(`journeys/${journey.journeyId}`);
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
