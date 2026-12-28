import { expect, test, type Page } from '@playwright/test';
import { feedTestIds } from '../../../src/components/feed/feedTestIds';
import { profileViewTestIds } from '../../../src/components/profile/view/profileViewTestIds';
import { testIds } from '../../../src/constants/testIds';
import { signIn } from '../helpers/signIn';
import {
  createStepOfSofia,
  openOwnProfile,
  readCount,
  readDocument,
  SOFIA,
} from './profileViewData';

// All of these change data, and only as Sofia.
test.describe.configure({ mode: 'serial' });

const THEO_STEP = 'demoseed-sketch-hundred-days';
const LIKE_DOCUMENT = `posts/${THEO_STEP}/likes/${SOFIA.userId}`;
const SAVE_DOCUMENT = `users/${SOFIA.userId}/savedSteps/${THEO_STEP}`;

const openTheoStep = async (page: Page) => {
  await page.goto('/user/demoseed-theo');
  const row = page.getByTestId(profileViewTestIds.stepRow(THEO_STEP));

  await expect(async () => {
    await page.getByTestId(profileViewTestIds.list).evaluate((list) => {
      list.scrollTop += 400;
    });
    await expect(row).toBeVisible({ timeout: 500 });
  }).toPass();

  return {
    likeButton: row.getByTestId(testIds.timeline.likeButton(THEO_STEP)),
    saveButton: row.getByTestId(testIds.timeline.saveButton(THEO_STEP)),
  };
};

const setPressed = async (
  button: ReturnType<Page['getByTestId']>,
  isPressed: boolean,
): Promise<void> => {
  if ((await button.getAttribute('aria-pressed')) !== String(isPressed)) {
    await button.click();
  }

  await expect(button).toHaveAttribute('aria-pressed', String(isPressed));
};

test('a like and a save survive a reload', async ({ page, request }) => {
  await signIn(page, SOFIA.credentials);
  const step = await openTheoStep(page);

  // A run that stopped halfway may have left them on.
  await setPressed(step.likeButton, false);
  await setPressed(step.saveButton, false);
  await expect.poll(() => readDocument(request, LIKE_DOCUMENT)).toBeNull();
  await expect.poll(() => readDocument(request, SAVE_DOCUMENT)).toBeNull();

  await setPressed(step.likeButton, true);
  await setPressed(step.saveButton, true);
  await expect.poll(() => readDocument(request, LIKE_DOCUMENT)).not.toBeNull();
  await expect.poll(() => readDocument(request, SAVE_DOCUMENT)).not.toBeNull();

  const reloadedStep = await openTheoStep(page);
  await expect(reloadedStep.likeButton).toHaveAttribute('aria-pressed', 'true');
  await expect(reloadedStep.saveButton).toHaveAttribute('aria-pressed', 'true');

  await setPressed(reloadedStep.likeButton, false);
  await setPressed(reloadedStep.saveButton, false);
  await expect.poll(() => readDocument(request, LIKE_DOCUMENT)).toBeNull();
  await expect.poll(() => readDocument(request, SAVE_DOCUMENT)).toBeNull();
});

test('a refused like changes back and says so', async ({ page }) => {
  await signIn(page, SOFIA.credentials);
  const { likeButton } = await openTheoStep(page);
  await setPressed(likeButton, false);
  const likesBefore = await likeButton.textContent();

  await page.route('**/documents:commit*', (route) =>
    route.fulfill({
      status: 403,
      headers: { 'access-control-allow-origin': '*' },
      json: { error: { code: 403, message: 'Refused by the test', status: 'PERMISSION_DENIED' } },
    }),
  );
  await likeButton.click();

  await expect(page.getByTestId(testIds.common.toast)).toContainText('Couldn’t send “I’m With You”');
  await expect(likeButton).toHaveAttribute('aria-pressed', 'false');
  await expect(likeButton).toHaveText(likesBefore ?? '');
});

test('I can delete my own step, after confirming', async ({ page, request }) => {
  const stepId = `profile-view-test-${Date.now()}`;
  const stepsCountBefore = await readCount(request, `users/${SOFIA.userId}`, 'stepsCount');
  await createStepOfSofia(request, { stepId, content: 'A step that is about to be deleted.' });

  await signIn(page, SOFIA.credentials);
  await openOwnProfile(page);

  const row = page.getByTestId(profileViewTestIds.stepRow(stepId));
  await expect(row).toBeVisible();
  await row.getByTestId(testIds.timeline.moreButton(stepId)).click();
  await page.getByTestId(feedTestIds.stepMenu.deleteButton).click();
  await page.getByTestId(testIds.common.cancelButton).click();
  await expect(page.getByTestId(feedTestIds.deleteStepDialog)).toHaveCount(0);
  expect(await readDocument(request, `posts/${stepId}`)).not.toBeNull();

  await row.getByTestId(testIds.timeline.moreButton(stepId)).click();
  await page.getByTestId(feedTestIds.stepMenu.deleteButton).click();
  await page.getByTestId(testIds.common.confirmButton).click();

  await expect(row).toHaveCount(0);
  await expect(page.getByTestId(feedTestIds.deleteStepDialog)).toHaveCount(0);
  await expect(page.getByTestId(testIds.profile.postsCount)).toHaveText(
    `${stepsCountBefore}Steps`,
  );
  expect(await readDocument(request, `posts/${stepId}`)).toBeNull();
  expect(await readCount(request, `users/${SOFIA.userId}`, 'stepsCount')).toBe(stepsCountBefore);
});

test('sharing copies the text in a browser without a share sheet', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'share', { value: undefined });
  });
  await signIn(page, SOFIA.credentials);
  await openOwnProfile(page);

  await page.getByTestId(testIds.timeline.shareButton('demoseed-run-river-path')).click();

  await expect(page.getByTestId(testIds.common.toast)).toContainText('Copied');
  const copiedText = await page.evaluate(() => navigator.clipboard.readText());
  expect(copiedText).toContain('Two kilometres along the river without stopping.');
  expect(copiedText).toContain('Sofia Reyes on HeroJourney');
});
