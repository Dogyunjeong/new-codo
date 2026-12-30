import type { Page } from '@playwright/test';
import { createTestIds } from '../../../src/components/create/createTestIds';
import { signIn } from '../support/signIn';
import { deleteDocuments } from '../support/storedDocuments';
import {
  contentInput,
  openNewStepWithParams,
  shareButton,
  shareStep,
} from './helpers/newStepModal';
import { expect, test } from './helpers/newStepTest';
import { readStepsOfUser } from './helpers/storedSteps';
import { createTestJourney, createTestStep } from './helpers/testJourneys';

const REFUSED_INSPIRATION_ERROR = /\[NewStep\] Failed to share the step: StepInspirationError/;

const shareWithRefusedInspiration = async (page: Page, message: string): Promise<void> => {
  await contentInput(page).fill('No eraser for me either');
  await shareButton(page).click();
  await expect(page.getByTestId(createTestIds.shareError)).toContainText(message);
  await expect(page.getByTestId(createTestIds.shareErrorRetryButton)).toBeHidden();
  await expect(contentInput(page)).toHaveValue('No eraser for me either');
};

test('a step whose inspiration was deleted can be shared without it', async ({
  page,
  person,
  otherPerson,
  expectedConsoleErrors,
}) => {
  expectedConsoleErrors.push(REFUSED_INSPIRATION_ERROR);
  await createTestJourney(person, { title: 'Learning the cello' });
  const otherJourney = await createTestJourney(otherPerson, {
    title: 'Sketching',
    isPrivate: false,
  });
  const inspiringStep = await createTestStep(otherPerson, otherJourney, { content: 'One pen' });
  await signIn(page, person);
  await openNewStepWithParams(page, { inspiredByStepId: inspiringStep.stepId });
  await expect(page.getByTestId(createTestIds.inspirationQuote)).toBeVisible();
  await deleteDocuments([`posts/${inspiringStep.stepId}`]);

  await shareWithRefusedInspiration(page, 'no longer available');
  await page.getByTestId(createTestIds.shareErrorRemoveInspirationButton).click();

  await expect(page.getByTestId(createTestIds.shareError)).toBeHidden();
  await expect(page.getByTestId(createTestIds.inspirationQuote)).toBeHidden();
  await shareStep(page);
  const steps = await readStepsOfUser(person.userId);
  expect(steps).toHaveLength(1);
  expect(steps[0]).toMatchObject({ content: 'No eraser for me either' });
});

test('a private inspiration can be kept by choosing a private journey', async ({
  page,
  person,
  expectedConsoleErrors,
}) => {
  expectedConsoleErrors.push(REFUSED_INSPIRATION_ERROR);
  const privateJourney = await createTestJourney(person, { title: 'Diary' });
  const publicJourney = await createTestJourney(person, { title: 'Sketching', isPrivate: false });
  const privateStep = await createTestStep(person, privateJourney, {
    content: 'One pen',
    isPrivate: true,
  });
  await signIn(page, person);
  await openNewStepWithParams(page, {
    journeyId: publicJourney.journeyId,
    inspiredByStepId: privateStep.stepId,
  });
  await expect(page.getByTestId(createTestIds.inspirationQuote)).toBeVisible();

  await shareWithRefusedInspiration(page, 'is private');
  await page.getByTestId(createTestIds.journeySelector).click();
  await page.getByTestId(createTestIds.journeyOption(privateJourney.journeyId)).click();

  await expect(page.getByTestId(createTestIds.shareError)).toBeHidden();
  await shareStep(page);
  expect(
    (await readStepsOfUser(person.userId)).filter(
      (step) => step.journeyId === privateJourney.journeyId,
    ),
  ).toHaveLength(2);
});
