import { feedTestIds } from '../../../src/components/feed/feedTestIds';
import { testIds } from '../../../src/constants/testIds';
import { feed as feedTexts } from '../../../src/i18n/locales/en/feed';
import { refuseFirestoreWrites } from '../support/firestoreConnection';
import { signIn } from '../support/signIn';
import { doesDocumentExist } from '../support/storedDocuments';
import {
  expectToast,
  getStepCard,
  goBackFromStep,
  openFollowingTab,
  openStepFromHome,
  openStepMenuOnHome,
} from './helpers/feedScreen';
import { expect, test } from './helpers/feedTest';

test('a like and an unlike are still right after a reload', async ({
  page,
  follower,
  authorStep,
}) => {
  const likePath = `posts/${authorStep.stepId}/likes/${follower.userId}`;
  const likeButton = page.getByTestId(testIds.feed.likeButton(authorStep.stepId));
  await signIn(page, follower);
  await openFollowingTab(page);
  await expect(likeButton).toHaveAccessibleName('I’m with you, Avery');
  await expect(likeButton).toHaveAttribute('aria-pressed', 'false');

  await likeButton.click();
  await expect(likeButton).toHaveAccessibleName('I’m with you, Avery. 1 person is with Avery');
  await expect(likeButton).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => doesDocumentExist(likePath)).toBe(true);

  await page.reload();
  await openFollowingTab(page);
  await expect(likeButton).toHaveAccessibleName('I’m with you, Avery. 1 person is with Avery');
  await expect(likeButton).toHaveAttribute('aria-pressed', 'true');

  await likeButton.click();
  await expect(likeButton).toHaveAccessibleName('I’m with you, Avery');
  await expect(likeButton).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => doesDocumentExist(likePath)).toBe(false);

  await page.reload();
  await openFollowingTab(page);
  await expect(likeButton).toHaveAccessibleName('I’m with you, Avery');
  await expect(likeButton).toHaveAttribute('aria-pressed', 'false');
});

test('a like in step detail also shows on Home', async ({ page, follower, authorStep }) => {
  await signIn(page, follower);
  await openFollowingTab(page);
  await openStepFromHome(page, authorStep);

  const detailLikeButton = page.getByTestId(feedTestIds.stepDetail.likeButton);
  await detailLikeButton.click();
  await expect(detailLikeButton).toHaveAttribute('aria-pressed', 'true');
  await expect
    .poll(() => doesDocumentExist(`posts/${authorStep.stepId}/likes/${follower.userId}`))
    .toBe(true);
  await goBackFromStep(page);

  const homeLikeButton = page.getByTestId(testIds.feed.likeButton(authorStep.stepId));
  await expect(homeLikeButton).toHaveAccessibleName('I’m with you, Avery. 1 person is with Avery');
  await expect(homeLikeButton).toHaveAttribute('aria-pressed', 'true');
});

test('Save in the menu keeps the step, and Remove from Saved lets it go', async ({
  page,
  follower,
  authorStep,
}) => {
  const savedStepPath = `users/${follower.userId}/savedSteps/${authorStep.stepId}`;
  const menu = page.getByTestId(feedTestIds.stepMenu.sheet);
  const saveButton = page.getByTestId(feedTestIds.stepMenu.saveButton);
  await signIn(page, follower);
  await openFollowingTab(page);

  await openStepMenuOnHome(page, authorStep);
  await expect(saveButton).toHaveText(new RegExp(`${feedTexts.stepMenu.save}$`));
  await saveButton.click();
  await expect(menu).toHaveCount(0);
  await expect.poll(() => doesDocumentExist(savedStepPath)).toBe(true);

  await page.reload();
  await openFollowingTab(page);
  await openStepMenuOnHome(page, authorStep);
  await expect(saveButton).toContainText(feedTexts.stepMenu.removeFromSaved);
  await saveButton.click();
  await expect(menu).toHaveCount(0);
  await expect.poll(() => doesDocumentExist(savedStepPath)).toBe(false);

  await openStepMenuOnHome(page, authorStep);
  await expect(saveButton).toHaveText(new RegExp(`${feedTexts.stepMenu.save}$`));
});

test.describe('when the server refuses a like', () => {
  test.use({ isConsoleErrorExpected: true });

  test('the heart goes back and a toast says so', async ({ page, follower, authorStep }) => {
    const likeButton = page.getByTestId(testIds.feed.likeButton(authorStep.stepId));
    await signIn(page, follower);
    await openFollowingTab(page);
    await expect(getStepCard(page, authorStep)).toBeVisible();
    await refuseFirestoreWrites(page);

    await likeButton.click();

    await expectToast(page, feedTexts.toasts.likeFailed);
    await expect(likeButton).toHaveAccessibleName('I’m with you, Avery');
    await expect(likeButton).toHaveAttribute('aria-pressed', 'false');
    expect(await doesDocumentExist(`posts/${authorStep.stepId}/likes/${follower.userId}`)).toBe(
      false,
    );
  });
});
