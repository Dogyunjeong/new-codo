import path from 'node:path';
import type { Page } from '@playwright/test';
import { createTestIds } from '../../../src/components/create/createTestIds';
import type { TestPerson } from '../support/testPeople';
import { BLOCKED_SAVING_ERRORS, blockSaving } from './helpers/blockedSaving';
import { addLink, contentInput, shareButton, signInAndOpenNewStep } from './helpers/newStepModal';
import { expect, test } from './helpers/newStepTest';
import { choosePhotos, PHOTO_PATHS } from './helpers/photos';
import { createTestJourney, createTestStep, saveStepForLater } from './helpers/testJourneys';

// Pictures to look at beside the mockups. They are only taken on request:
//   E2E_SCREENSHOT_FOLDER=/some/folder yarn e2e:web create/screenshots
const SCREENSHOT_FOLDER = process.env.E2E_SCREENSHOT_FOLDER;
const COLOR_SCHEMES = ['light', 'dark'] as const;

const fillStep = async (page: Page): Promise<void> => {
  await contentInput(page).fill(
    'Played the whole first suite for the neighbours tonight, wrong notes and all. #cello #smallwins',
  );
  await choosePhotos(page, PHOTO_PATHS.slice(0, 2));
  await expect(page.getByTestId(createTestIds.photo(1))).toBeVisible();
  await addLink(page, 'https://example.com/cello');
  await page.getByTestId(createTestIds.momentOption('up')).click();
};

const prepareJourneysAndSavedSteps = async (person: TestPerson, otherPerson: TestPerson) => {
  await createTestJourney(person, {
    title: 'Learning the cello',
    lastStepMinutesAgo: 5,
    stepsCount: 12,
  });
  await createTestJourney(person, {
    title: 'Allotment 14B',
    category: 'health',
    lastStepMinutesAgo: 60 * 24 * 40,
    stepsCount: 3,
  });
  const journey = await createTestJourney(otherPerson, { title: 'Sketching', isPrivate: false });
  const savedStep = await createTestStep(otherPerson, journey, {
    content: 'Day 100. The rule that kept me going: one pen, no rubbing out.',
  });
  await saveStepForLater(person, savedStep);
  return savedStep;
};

COLOR_SCHEMES.forEach((colorScheme) => {
  test.describe(`New Step pictures in ${colorScheme} mode`, () => {
    test.skip(!SCREENSHOT_FOLDER, 'Set E2E_SCREENSHOT_FOLDER to take pictures.');
    test.use({ colorScheme });

    const takePicture = async (page: Page, name: string): Promise<void> => {
      // Sheets and dialogs fade in.
      await page.waitForTimeout(600);
      await page.screenshot({
        path: path.join(SCREENSHOT_FOLDER ?? '', `${name}-${colorScheme}.png`),
      });
    };

    test('empty, pickers and link dialog', async ({ page, person, otherPerson }) => {
      const savedStep = await prepareJourneysAndSavedSteps(person, otherPerson);
      await signInAndOpenNewStep(page, person);
      await expect(page.getByTestId(createTestIds.journeySelector)).toContainText('journey');
      await takePicture(page, 'empty');

      await page.getByTestId(createTestIds.journeySelector).click();
      await expect(page.getByTestId(createTestIds.journeySheet)).toBeVisible();
      await takePicture(page, 'journey-picker');
      await page.keyboard.press('Escape');

      await page.getByTestId(createTestIds.addInspirationButton).click();
      await expect(
        page.getByTestId(createTestIds.inspirationOption(savedStep.stepId)),
      ).toBeVisible();
      await takePicture(page, 'inspiration-picker');
      await page.getByTestId(createTestIds.inspirationSearchInput).focus();
      await takePicture(page, 'inspiration-search-focused');
      await page.keyboard.press('Escape');

      await page.getByTestId(createTestIds.linkButton).click();
      await expect(page.getByTestId(createTestIds.linkDialog)).toBeVisible();
      await takePicture(page, 'link');
      await page.getByTestId(createTestIds.linkInput).fill('not a link');
      await page.getByTestId(createTestIds.linkInput).blur();
      await takePicture(page, 'link-invalid');
    });

    test('filled, leaving and failed share', async ({
      page,
      person,
      otherPerson,
      expectedConsoleErrors,
    }) => {
      expectedConsoleErrors.push(...BLOCKED_SAVING_ERRORS);
      const savedStep = await prepareJourneysAndSavedSteps(person, otherPerson);
      await signInAndOpenNewStep(page, person);
      await fillStep(page);
      await takePicture(page, 'filled-top');
      await page.getByTestId(createTestIds.addInspirationButton).click();
      await page.getByTestId(createTestIds.inspirationOption(savedStep.stepId)).click();
      await page.getByTestId(createTestIds.inspirationQuote).scrollIntoViewIfNeeded();
      await takePicture(page, 'filled-bottom');

      await page.getByTestId(createTestIds.closeButton).click();
      await expect(page.getByTestId(createTestIds.leaveDialog)).toBeVisible();
      await takePicture(page, 'leave');
      await page.getByTestId(createTestIds.keepEditingButton).click();

      await blockSaving(page);
      await shareButton(page).click();
      await takePicture(page, 'sharing');
      await expect(page.getByTestId(createTestIds.shareError)).toBeVisible({ timeout: 60_000 });
      await takePicture(page, 'failed-share');
    });

    test('no journeys', async ({ page, person }) => {
      await signInAndOpenNewStep(page, person);
      await expect(page.getByTestId(createTestIds.createFirstJourneyButton)).toBeVisible();
      await takePicture(page, 'no-journeys');
    });
  });
});
