import { journeyTestIds } from '../../../src/components/journey/journeyTestIds';
import { testIds } from '../../../src/constants/testIds';
import { signIn } from '../helpers/signIn';
import { isDocumentStored } from './helpers/firebaseEmulatorRequests';
import {
  cutFirestoreConnection,
  LOST_CONNECTION_ERRORS,
  restoreFirestoreConnection,
} from './helpers/firestoreConnection';
import {
  getTimelineSteps,
  openMyJourneysTab,
  signInAndOpenJourney,
} from './helpers/journeyScreens';
import { expect, test } from './helpers/journeyTest';
import { createTestJourney, createTestStep, hoursAgo } from './helpers/testJourneys';
import { createTestPerson } from './helpers/testPeople';

test('the timeline shows the newest step first', async ({ page }) => {
  const owner = await createTestPerson('Tilda Timeline');
  const journey = await createTestJourney(owner, {
    title: 'In order',
    steps: [
      createTestStep('The middle step', hoursAgo(20)),
      createTestStep('The oldest step', hoursAgo(300)),
      createTestStep('The newest step', hoursAgo(1)),
    ],
  });

  await signInAndOpenJourney(page, owner, journey.journeyId);

  await expect(getTimelineSteps(page)).toHaveCount(3);
  await expect(getTimelineSteps(page)).toContainText([
    'The newest step',
    'The middle step',
    'The oldest step',
  ]);
});

test('a like and a save are still there after a reload', async ({ page }) => {
  const [owner, reader] = await Promise.all([
    createTestPerson('Owen Owner'),
    createTestPerson('Rosa Reader'),
  ]);
  const step = createTestStep('Worth keeping', hoursAgo(3));
  const journey = await createTestJourney(owner, { title: 'Liked and saved', steps: [step] });
  await signInAndOpenJourney(page, reader, journey.journeyId);
  const likeButton = page.getByTestId(testIds.timeline.likeButton(step.stepId));
  const moreButton = page.getByTestId(testIds.timeline.moreButton(step.stepId));
  const saveMenuItem = page.getByTestId(journeyTestIds.detail.stepMenuSave);

  await expect(likeButton).toHaveAttribute('aria-pressed', 'false');
  await likeButton.click();
  await expect(likeButton).toHaveAttribute('aria-pressed', 'true');
  await moreButton.click();
  await expect(saveMenuItem).toHaveAccessibleName('Save');
  await saveMenuItem.click();

  // Both show at once, so wait until the server has them too.
  await expect
    .poll(() => isDocumentStored(`posts/${step.stepId}/likes/${reader.userId}`))
    .toBe(true);
  await expect
    .poll(() => isDocumentStored(`users/${reader.userId}/savedSteps/${step.stepId}`))
    .toBe(true);
  await page.reload();

  await expect(likeButton).toHaveAttribute('aria-pressed', 'true');
  await expect(likeButton).toHaveAccessibleName('Like, 1 like');
  await moreButton.click();
  await expect(saveMenuItem).toHaveAccessibleName('Remove from Saved');
});

test('following the owner is still on after a reload', async ({ page }) => {
  const [owner, reader] = await Promise.all([
    createTestPerson('Fern Followed'),
    createTestPerson('Finn Follower'),
  ]);
  const journey = await createTestJourney(owner, { title: 'Worth following' });
  await signInAndOpenJourney(page, reader, journey.journeyId);
  const followButton = page.getByTestId(journeyTestIds.detail.followButton);

  await expect(page.getByTestId(journeyTestIds.detail.ownerRow)).toContainText('Fern Followed');
  await expect(followButton).toHaveText('Follow');
  await followButton.click();
  await expect(followButton).toHaveText('Following');

  await expect
    .poll(() => isDocumentStored(`follows/${reader.userId}_${owner.userId}`))
    .toBe(true);
  await page.reload();
  await expect(followButton).toHaveText('Following');
});

test('only the owner can edit, delete or add steps', async ({ page, browser }) => {
  const [owner, reader] = await Promise.all([
    createTestPerson('Olive Owner'),
    createTestPerson('Vera Visitor'),
  ]);
  const step = createTestStep('Look, but do not touch', hoursAgo(3));
  const journey = await createTestJourney(owner, { title: 'Mine', steps: [step] });

  await signInAndOpenJourney(page, owner, journey.journeyId);
  await expect(page.getByTestId(journeyTestIds.detail.addStepButton)).toBeVisible();
  await expect(page.getByTestId(journeyTestIds.detail.followButton)).toBeHidden();
  await page.getByTestId(journeyTestIds.detail.menuButton).click();
  await expect(page.getByTestId(journeyTestIds.detail.menuEdit)).toBeVisible();
  await expect(page.getByTestId(journeyTestIds.detail.menuDelete)).toBeVisible();

  const readerContext = await browser.newContext();
  const readerPage = await readerContext.newPage();
  await signInAndOpenJourney(readerPage, reader, journey.journeyId);
  await expect(getTimelineSteps(readerPage)).toHaveCount(1);
  await expect(readerPage.getByTestId(journeyTestIds.detail.shareButton)).toBeVisible();
  await expect(readerPage.getByTestId(journeyTestIds.detail.menuButton)).toBeHidden();
  await expect(readerPage.getByTestId(journeyTestIds.detail.addStepButton)).toBeHidden();

  await readerPage.getByTestId(testIds.timeline.moreButton(step.stepId)).click();
  await expect(readerPage.getByTestId(journeyTestIds.detail.stepMenuShare)).toBeVisible();
  await expect(readerPage.getByTestId(journeyTestIds.detail.stepMenuDelete)).toBeHidden();
  await readerContext.close();
});

test('deleting a journey deletes its steps too', async ({ page }) => {
  const owner = await createTestPerson('Delia Delete');
  const [firstStep, secondStep] = [
    createTestStep('Gone soon', hoursAgo(30)),
    createTestStep('Gone as well', hoursAgo(3)),
  ];
  const [journey, otherJourney] = await Promise.all([
    createTestJourney(owner, { title: 'Let it go', steps: [firstStep, secondStep] }),
    createTestJourney(owner, { title: 'Still here' }),
  ]);
  await signIn(page, owner);
  await openMyJourneysTab(page);
  const journeyCard = page.getByTestId(journeyTestIds.myJourneys.journeyCard(journey.journeyId));
  await journeyCard.click();

  await page.getByTestId(journeyTestIds.detail.menuButton).click();
  await page.getByTestId(journeyTestIds.detail.menuDelete).click();
  const deleteDialog = page.getByTestId(testIds.common.confirmDialog);
  await expect(deleteDialog).toContainText('Let it go and its 2 steps will be deleted');
  await deleteDialog.getByTestId(testIds.common.confirmButton).click();

  await expect(
    page.getByTestId(journeyTestIds.myJourneys.journeyCard(otherJourney.journeyId)),
  ).toBeVisible();
  await expect(journeyCard).toBeHidden();
  const documentsLeft = await Promise.all(
    [
      `journeys/${journey.journeyId}`,
      `posts/${firstStep.stepId}`,
      `posts/${secondStep.stepId}`,
    ].map(isDocumentStored),
  );
  expect(documentsLeft).toEqual([false, false, false]);

  await page.goto(`/journey/${journey.journeyId}`);
  await expect(page.getByTestId(journeyTestIds.detail.notAvailable)).toBeVisible();
});

test.describe('without a connection', () => {
  test.use({ allowedConsoleErrors: LOST_CONNECTION_ERRORS });

  test('an error with a retry button shows, and the retry loads the journey', async ({ page }) => {
    const owner = await createTestPerson('Romy Retry');
    const journey = await createTestJourney(owner, {
      title: 'Worth the wait',
      steps: [createTestStep('Loaded in the end', hoursAgo(3))],
    });
    await signIn(page, owner);
    await cutFirestoreConnection(page);
    await page.goto(`/journey/${journey.journeyId}`);

    const errorState = page.getByTestId(journeyTestIds.detail.error);
    await expect(errorState).toContainText('Couldn’t load this journey');

    await restoreFirestoreConnection(page);
    await errorState.getByTestId(testIds.common.retryButton).click();
    await expect(page.getByTestId(journeyTestIds.detail.title)).toHaveText('Worth the wait');
    await expect(getTimelineSteps(page)).toHaveCount(1);
  });
});
