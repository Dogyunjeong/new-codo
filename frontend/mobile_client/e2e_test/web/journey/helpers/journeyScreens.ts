import { expect, type Locator, type Page } from '@playwright/test';
import { journeyStepsTestIds } from '../../../../src/components/journey/detail/steps/journeyStepsTestIds';
import { journeyTestIds } from '../../../../src/components/journey/journeyTestIds';
import { myJourneysTestIds } from '../../../../src/components/journey/myJourneysTestIds';
import { testIds } from '../../../../src/constants/testIds';
import { signIn } from '../../support/signIn';
import type { TestPerson } from '../../support/testPeople';

/** Opens the tab from inside the app, so what the app has in memory stays. */
export const openMyJourneysTab = async (page: Page): Promise<void> => {
  await page.getByTestId(testIds.navigation.journeyTab).click();
  await expect(page.getByTestId(myJourneysTestIds.screen)).toBeVisible();
};

export const signInAndOpenMyJourneys = async (page: Page, person: TestPerson): Promise<void> => {
  await signIn(page, person);
  await openMyJourneysTab(page);
};

export const signInAndOpenJourney = async (
  page: Page,
  person: TestPerson,
  journeyId: string,
): Promise<void> => {
  await signIn(page, person);
  await page.goto(`/journey/${journeyId}`);
};

export const signInAndOpenNewJourneyForm = async (
  page: Page,
  person: TestPerson,
): Promise<void> => {
  await signInAndOpenMyJourneys(page, person);
  await page.getByTestId(`${myJourneysTestIds.empty}-action-button`).click();
  await expect(page.getByTestId(journeyTestIds.form.titleInput)).toBeVisible();
};

/** Longer than the form waits for a save */
const SAVE_TIMEOUT_MS = 16_000;

/** Needs `holdFirestoreWrites` and `page.clock.install()` first, so the wait takes no time. */
export const submitFormUntilTimeout = async (page: Page): Promise<void> => {
  const submitButton = page.getByTestId(journeyTestIds.form.submitButton);
  await submitButton.click();
  await expect(submitButton).toBeDisabled();
  await page.clock.fastForward(SAVE_TIMEOUT_MS);
  await expect(page.getByTestId(testIds.common.toast)).toBeVisible();
  await expect(submitButton).toBeEnabled();
};

export const discardForm = async (page: Page): Promise<void> => {
  await page.getByTestId(journeyTestIds.form.closeButton).click();
  const discardDialog = page.getByTestId(testIds.common.confirmDialog);
  await discardDialog.getByTestId(testIds.common.confirmButton).click();
  await expect(page.getByTestId(journeyTestIds.form.titleInput)).toBeHidden();
};

/** The steps of the open journey, from top to bottom. */
export const getJourneySteps = (page: Page): Locator =>
  page.getByTestId(new RegExp(`^${journeyStepsTestIds.card('')}`));
