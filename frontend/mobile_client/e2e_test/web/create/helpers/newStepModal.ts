import { expect, type Locator, type Page } from '@playwright/test';
import { createTestIds } from '../../../../src/components/create/createTestIds';
import { testIds } from '../../../../src/constants/testIds';
import type { AddStepModalParams } from '../../../../src/contexts/AddStepModalContext';
import { signIn } from '../../support/signIn';
import type { TestPerson } from '../../support/testPeople';
import { showNewStepModal } from './appContexts';

export const openNewStep = async (page: Page): Promise<void> => {
  await page.getByTestId(testIds.navigation.createTab).click();
  await expect(page.getByTestId(createTestIds.contentInput)).toBeVisible();
};

export const signInAndOpenNewStep = async (page: Page, person: TestPerson): Promise<void> => {
  await signIn(page, person);
  await openNewStep(page);
};

/** Opens the modal as another screen does, with a journey or an inspiring step filled in. */
export const openNewStepWithParams = async (
  page: Page,
  params: AddStepModalParams,
): Promise<void> => {
  await showNewStepModal(page, params);
  await expect(page.getByTestId(createTestIds.contentInput)).toBeVisible();
};

export const contentInput = (page: Page): Locator => page.getByTestId(createTestIds.contentInput);

export const shareButton = (page: Page): Locator => page.getByTestId(createTestIds.shareButton);

export const expectNewStepClosed = async (page: Page): Promise<void> => {
  await expect(contentInput(page)).toBeHidden({ timeout: 30_000 });
};

export const shareStep = async (page: Page): Promise<void> => {
  await expect(shareButton(page)).toBeEnabled();
  await shareButton(page).click();
  await expectNewStepClosed(page);
};

export const addLink = async (page: Page, linkUrl: string): Promise<void> => {
  await page.getByTestId(createTestIds.linkButton).click();
  await page.getByTestId(createTestIds.linkInput).fill(linkUrl);
  await page.getByTestId(createTestIds.linkConfirmButton).click();
  await expect(page.getByTestId(createTestIds.linkDialog)).toBeHidden();
};
