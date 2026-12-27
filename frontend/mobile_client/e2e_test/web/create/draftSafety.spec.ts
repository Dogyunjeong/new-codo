import type { Page } from '@playwright/test';
import { createTestIds } from '../../../src/components/create/createTestIds';
import { testIds } from '../../../src/constants/testIds';
import { signIn } from '../helpers/signIn';
import { signOutOfApp } from './helpers/appContexts';
import {
  contentInput,
  expectNewStepClosed,
  openNewStep,
  signInAndOpenNewStep,
} from './helpers/newStepModal';
import { expect, test } from './helpers/newStepTest';
import { choosePhotos, PHOTO_PATHS } from './helpers/photos';
import { createTestJourney } from './helpers/testPerson';

/** Leaves room in the browser's storage for a text, but not for a photo. */
const fillBrowserStorage = (page: Page): Promise<void> =>
  page.evaluate(() => {
    const ROOM_FOR_TEXT = 1500;

    const canStore = (length: number): boolean => {
      try {
        localStorage.setItem('e2e-filler', 'x'.repeat(length));
        return true;
      } catch {
        return false;
      }
    };

    const findLargestLength = (fits: number, tooLong: number): number => {
      if (tooLong - fits <= 1) {
        return fits;
      }

      const middle = Math.floor((fits + tooLong) / 2);
      return canStore(middle)
        ? findLargestLength(middle, tooLong)
        : findLargestLength(fits, middle);
    };

    const largestLength = findLargestLength(0, 12_000_000);
    localStorage.setItem('e2e-filler', 'x'.repeat(largestLength - ROOM_FOR_TEXT));
  });

const hideBrowserTab = (page: Page): Promise<void> =>
  page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });

test('a draft with photos too large for the browser keeps its text', async ({ page, person }) => {
  await createTestJourney(person, { title: 'Learning the cello' });
  await signInAndOpenNewStep(page, person);
  await contentInput(page).fill('The text matters more');
  await choosePhotos(page, [PHOTO_PATHS[0]]);
  await expect(page.getByTestId(createTestIds.photo(0))).toBeVisible();
  await fillBrowserStorage(page);

  await page.getByTestId(createTestIds.closeButton).click();
  await page.getByTestId(createTestIds.keepDraftButton).click();

  await expect(page.getByText('Draft kept without its photos')).toBeVisible();
  await expectNewStepClosed(page);
  await openNewStep(page);
  await expect(contentInput(page)).toHaveValue('The text matters more');
  await expect(page.getByTestId(createTestIds.photo(0))).toHaveCount(0);
});

test('a step survives when the app is ended in the background', async ({ page, person }) => {
  await createTestJourney(person, { title: 'Learning the cello' });
  await signInAndOpenNewStep(page, person);
  await contentInput(page).fill('Interrupted by a call');

  await hideBrowserTab(page);
  await page.reload();
  await expect(page.getByTestId(testIds.navigation.homeTab)).toBeVisible();
  await openNewStep(page);

  await expect(contentInput(page)).toHaveValue('Interrupted by a call');
});

test('after signing out with an open step, the next person starts closed and empty', async ({
  page,
  person,
  otherPerson,
}) => {
  await createTestJourney(person, { title: 'Learning the cello' });
  await createTestJourney(otherPerson, { title: 'Sketching' });
  await signInAndOpenNewStep(page, person);
  await contentInput(page).fill('Private thoughts');

  await signOutOfApp(page);
  await expect(page.getByTestId(testIds.navigation.homeTab)).toBeHidden();
  await signIn(page, otherPerson.credentials);

  await expect(contentInput(page)).toBeHidden();
  await openNewStep(page);
  await expect(contentInput(page)).toHaveValue('');
  await expect(page.getByTestId(createTestIds.journeySelector)).toContainText('Sketching');
});
