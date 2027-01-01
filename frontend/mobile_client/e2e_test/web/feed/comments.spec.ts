import type { Locator, Page } from '@playwright/test';
import { feedTestIds } from '../../../src/components/feed/feedTestIds';
import { testIds } from '../../../src/constants/testIds';
import { feed as feedTexts } from '../../../src/i18n/locales/en/feed';
import { cutFirestoreOff } from '../support/firestoreConnection';
import { signIn } from '../support/signIn';
import { goBackFromStep, openFollowingTab, openStep, openStepFromHome } from './helpers/feedScreen';
import { expect, test } from './helpers/feedTest';
import { refuseQueries } from './helpers/firestoreTraffic';

/** Firestore makes the comment's id, so a row is found by its text. */
const COMMENT_ROW_TEST_ID = /^comment-[A-Za-z0-9]{20}$/;

const getCommentRow = (page: Page, text: string): Locator =>
  page.getByTestId(COMMENT_ROW_TEST_ID).filter({ hasText: text });

const sendComment = async (page: Page, text: string): Promise<void> => {
  await page.getByTestId(feedTestIds.comments.input).fill(text);
  await page.getByTestId(feedTestIds.comments.sendButton).click();
  await expect(getCommentRow(page, text)).toBeVisible();
  await expect(page.getByTestId(feedTestIds.comments.input)).toHaveValue('');
};

test('comment, reply and delete, and Home shows the same count', async ({
  page,
  follower,
  authorStep,
}) => {
  const homeCommentButton = page.getByTestId(testIds.feed.commentButton(authorStep.stepId));
  const detailCommentButton = page.getByTestId(feedTestIds.stepDetail.commentButton);
  await signIn(page, follower);
  await openFollowingTab(page);
  await expect(homeCommentButton).toHaveAccessibleName('Comment, 0 comments');

  await openStepFromHome(page, authorStep);
  await expect(page.getByTestId(feedTestIds.comments.empty)).toContainText(
    feedTexts.comments.empty.title,
  );
  await sendComment(page, 'First comment');
  await expect(page.getByTestId(feedTestIds.comments.empty)).toHaveCount(0);

  await getCommentRow(page, 'First comment')
    .locator('[data-testid^="comment-reply-button-"]')
    .click();
  await expect(page.getByTestId(feedTestIds.comments.replyBar)).toContainText(
    `@${follower.username}`,
  );
  await expect(page.getByTestId(feedTestIds.comments.input)).toBeFocused();
  await sendComment(page, 'A reply to it');
  await expect(page.getByTestId(feedTestIds.comments.replyBar)).toHaveCount(0);
  await expect(detailCommentButton).toHaveAccessibleName('Comment, 2 comments');

  await goBackFromStep(page);
  await expect(homeCommentButton).toHaveAccessibleName('Comment, 2 comments');

  await openStepFromHome(page, authorStep);
  await getCommentRow(page, 'A reply to it')
    .locator('[data-testid^="comment-delete-button-"]')
    .click();
  const deleteDialog = page.getByTestId(feedTestIds.comments.deleteDialog);
  await expect(deleteDialog).toContainText(feedTexts.comments.deleteDialog.title);
  await deleteDialog.getByTestId(testIds.common.confirmButton).click();
  await expect(deleteDialog).toHaveCount(0);
  await expect(getCommentRow(page, 'A reply to it')).toHaveCount(0);
  await expect(getCommentRow(page, 'First comment')).toBeVisible();

  await goBackFromStep(page);
  await expect(homeCommentButton).toHaveAccessibleName('Comment, 1 comment');

  // The server has the same answer as the open screens.
  await page.reload();
  await openFollowingTab(page);
  await expect(homeCommentButton).toHaveAccessibleName('Comment, 1 comment');
  await openStepFromHome(page, authorStep);
  await expect(getCommentRow(page, 'First comment')).toBeVisible();
  await expect(getCommentRow(page, 'A reply to it')).toHaveCount(0);
});

test('an empty comment cannot be sent', async ({ page, follower, authorStep }) => {
  await signIn(page, follower);
  await openStep(page, authorStep);
  const sendButton = page.getByTestId(feedTestIds.comments.sendButton);

  await expect(sendButton).toBeDisabled();
  await page.getByTestId(feedTestIds.comments.input).fill('   ');
  await expect(sendButton).toBeDisabled();
  await page.getByTestId(feedTestIds.comments.input).fill('Now it has words');
  await expect(sendButton).toBeEnabled();
});

test.describe('when comments cannot load', () => {
  test.use({ isConsoleErrorExpected: true });

  test('the step stays, and Try Again brings the comments', async ({
    page,
    follower,
    authorStep,
  }) => {
    await signIn(page, follower);
    const allowQueries = await refuseQueries(page, 'comments');

    await openStep(page, authorStep);
    const errorState = page.getByTestId(feedTestIds.comments.error);
    await expect(errorState).toContainText(feedTexts.comments.error.title);

    await allowQueries();
    await errorState.getByTestId(testIds.common.retryButton).click();
    await expect(page.getByTestId(feedTestIds.comments.empty)).toBeVisible();
    await expect(errorState).toHaveCount(0);
  });
});

test.describe('when a comment cannot be sent', () => {
  test.use({ isConsoleErrorExpected: true });

  test('without a connection a toast says so, and the text stays', async ({
    page,
    follower,
    authorStep,
  }) => {
    const input = page.getByTestId(feedTestIds.comments.input);
    await signIn(page, follower);
    await openStep(page, authorStep);
    await expect(page.getByTestId(feedTestIds.comments.empty)).toBeVisible();
    const restoreConnection = await cutFirestoreOff(page);

    await input.fill('Written in a tunnel');
    await page.getByTestId(feedTestIds.comments.sendButton).click();

    // Firestore gives up after 6 to 10 seconds.
    await expect(page.getByTestId(testIds.common.toast)).toContainText(
      feedTexts.toasts.sendCommentFailed,
      { timeout: 15_000 },
    );
    await expect(input).toHaveValue('Written in a tunnel');
    await expect(getCommentRow(page, 'Written in a tunnel')).toHaveCount(0);

    await restoreConnection();
    await page.getByTestId(feedTestIds.comments.sendButton).click();
    await expect(getCommentRow(page, 'Written in a tunnel')).toHaveCount(1);
    await expect(input).toHaveValue('');
  });
});
