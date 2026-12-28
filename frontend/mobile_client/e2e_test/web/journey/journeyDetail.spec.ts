import { journeyLineTestIds } from '../../../src/components/journey/detail/line/journeyLineTestIds';
import { journeyTestIds } from '../../../src/components/journey/journeyTestIds';
import { myJourneysTestIds } from '../../../src/components/journey/myJourneysTestIds';
import { testIds } from '../../../src/constants/testIds';
import { signIn } from '../helpers/signIn';
import { deleteDocument, isDocumentStored, writeDocuments } from './helpers/firebaseEmulatorRequests';
import {
  cutFirestoreConnection,
  FIRESTORE_COMMITS,
  holdFirestoreWrites,
  LOST_CONNECTION_ERRORS,
  restoreFirestoreConnection,
} from './helpers/firestoreConnection';
import {
  getJourneySteps,
  openMyJourneysTab,
  signInAndOpenJourney,
} from './helpers/journeyScreens';
import { expect, test } from './helpers/journeyTest';
import { createTestJourney, createTestStep, hoursAgo } from './helpers/testJourneys';
import { createTestPerson } from './helpers/testPeople';

test('the journey line shows the oldest step first', async ({ page }) => {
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

  await expect(getJourneySteps(page)).toHaveCount(3);
  await expect(getJourneySteps(page)).toContainText([
    'The oldest step',
    'The middle step',
    'The newest step',
  ]);
});

test('a saved step is still saved after a reload', async ({ page }) => {
  const [owner, reader] = await Promise.all([
    createTestPerson('Owen Owner'),
    createTestPerson('Rosa Reader'),
  ]);
  const step = createTestStep('Worth keeping', hoursAgo(3));
  const journey = await createTestJourney(owner, { title: 'Saved', steps: [step] });
  await signInAndOpenJourney(page, reader, journey.journeyId);
  const stepMenuButton = page.getByTestId(journeyLineTestIds.stepMenuButton(step.stepId));
  const saveMenuItem = page.getByTestId(journeyTestIds.detail.stepMenuSave);

  await stepMenuButton.click();
  await expect(saveMenuItem).toHaveAccessibleName('Save');
  await saveMenuItem.click();

  // It shows at once, so wait until the server has it too.
  await expect
    .poll(() => isDocumentStored(`users/${reader.userId}/savedSteps/${step.stepId}`))
    .toBe(true);
  await page.reload();

  await stepMenuButton.click();
  await expect(saveMenuItem).toHaveAccessibleName('Remove from Saved');
});

test('everyone sees how many people are with the author', async ({ page }) => {
  const [owner, reader] = await Promise.all([
    createTestPerson('Olga Owner'),
    createTestPerson('Quinn Quiet'),
  ]);
  const stepWithOnePerson = createTestStep('Someone is with me', hoursAgo(30), 1);
  const stepWithNobody = createTestStep('Only just written', hoursAgo(3));
  const journey = await createTestJourney(owner, {
    title: 'Not alone',
    steps: [stepWithOnePerson, stepWithNobody],
  });
  await signInAndOpenJourney(page, reader, journey.journeyId);

  await expect(
    page.getByTestId(journeyLineTestIds.step(stepWithOnePerson.stepId)),
  ).toContainText('1 person is with Olga');
  const lineStepWithNobody = page.getByTestId(journeyLineTestIds.step(stepWithNobody.stepId));
  await expect(lineStepWithNobody).toContainText(stepWithNobody.content);
  await expect(lineStepWithNobody).not.toContainText('with Olga');
});

test('following the owner is still on after a reload', async ({ page }) => {
  const [owner, reader] = await Promise.all([
    createTestPerson('Fern Followed'),
    createTestPerson('Finn Follower'),
  ]);
  const journey = await createTestJourney(owner, {
    title: 'Worth following',
    steps: [createTestStep('On my way', hoursAgo(3))],
  });
  await signInAndOpenJourney(page, reader, journey.journeyId);
  const followButton = page.getByTestId(journeyTestIds.detail.followButton);

  await expect(page.getByTestId(journeyTestIds.detail.whereTheyAreNow)).toContainText(
    'This is where Fern is now.',
  );
  await expect(followButton).toHaveText('Follow Fern');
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
  await expect(getJourneySteps(readerPage)).toHaveCount(1);
  await expect(readerPage.getByTestId(journeyTestIds.detail.addStepButton)).toBeHidden();
  await readerPage.getByTestId(journeyTestIds.detail.menuButton).click();
  await expect(readerPage.getByTestId(journeyTestIds.detail.menuShare)).toBeVisible();
  await expect(readerPage.getByTestId(journeyTestIds.detail.menuEdit)).toBeHidden();
  await expect(readerPage.getByTestId(journeyTestIds.detail.menuDelete)).toBeHidden();
  await readerPage.getByTestId(testIds.common.cancelButton).click();
  await expect(readerPage.getByTestId(journeyTestIds.detail.menuShare)).toBeHidden();

  await readerPage.getByTestId(journeyLineTestIds.stepMenuButton(step.stepId)).click();
  await expect(readerPage.getByTestId(journeyTestIds.detail.stepMenuShare)).toBeVisible();
  await expect(readerPage.getByTestId(journeyTestIds.detail.stepMenuAudience)).toBeHidden();
  await expect(readerPage.getByTestId(journeyTestIds.detail.stepMenuDelete)).toBeHidden();
  await readerContext.close();
});

test('a private journey and its steps can’t be shared', async ({ page }) => {
  const owner = await createTestPerson('Petra Private');
  const step = createTestStep('Only for me', hoursAgo(3));
  const journey = await createTestJourney(owner, { title: 'Mine', isPrivate: true, steps: [step] });
  await signInAndOpenJourney(page, owner, journey.journeyId);

  await page.getByTestId(journeyTestIds.detail.menuButton).click();
  await expect(page.getByTestId(journeyTestIds.detail.menuEdit)).toBeVisible();
  await expect(page.getByTestId(journeyTestIds.detail.menuShare)).toBeHidden();
  await page.getByTestId(testIds.common.cancelButton).click();
  await expect(page.getByTestId(journeyTestIds.detail.menuEdit)).toBeHidden();

  await page.getByTestId(journeyLineTestIds.stepMenuButton(step.stepId)).click();
  await expect(page.getByTestId(journeyTestIds.detail.stepMenuSave)).toBeVisible();
  await expect(page.getByTestId(journeyTestIds.detail.stepMenuShare)).toBeHidden();
  await expect(page.getByTestId(journeyTestIds.detail.stepMenuAudience)).toBeHidden();
});

test.describe('changes the server refuses', () => {
  test.use({ allowedConsoleErrors: /Failed to load resource|@firebase\/firestore/ });

  test('a follow goes back, with a message', async ({ page }) => {
    const [owner, reader] = await Promise.all([
      createTestPerson('Olaf Owner'),
      createTestPerson('Rhea Refused'),
    ]);
    const step = createTestStep('Still on my way', hoursAgo(3));
    const journey = await createTestJourney(owner, { title: 'Refused', steps: [step] });
    await signInAndOpenJourney(page, reader, journey.journeyId);
    const followButton = page.getByTestId(journeyTestIds.detail.followButton);
    const toast = page.getByTestId(testIds.common.toast);
    await expect(followButton).toHaveText('Follow Olaf');
    await deleteDocument(`users/${owner.userId}`);

    await followButton.click();
    await expect(toast).toContainText(`Couldn’t follow @${owner.username}. Try again.`);
    await expect(followButton).toHaveText('Follow Olaf');
  });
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
  const journeyCard = page.getByTestId(myJourneysTestIds.journeyCard(journey.journeyId));
  // The ring that adds a step lies on the card, so press beside it.
  await journeyCard.click({ position: { x: 24, y: 12 } });

  await page.getByTestId(journeyTestIds.detail.menuButton).click();
  await page.getByTestId(journeyTestIds.detail.menuDelete).click();
  const deleteDialog = page.getByTestId(testIds.common.confirmDialog);
  await expect(deleteDialog).toContainText('Let it go and its 2 steps will be deleted');
  await deleteDialog.getByTestId(testIds.common.confirmButton).click();

  await expect(
    page.getByTestId(myJourneysTestIds.journeyCard(otherJourney.journeyId)),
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
    await expect(getJourneySteps(page)).toHaveCount(1);
  });

  test('a step that can’t be saved goes back, also after the connection returns', async ({
    page,
  }) => {
    const [owner, reader] = await Promise.all([
      createTestPerson('Oona Owner'),
      createTestPerson('Stella Stalled'),
    ]);
    const step = createTestStep('Saved in a tunnel', hoursAgo(3));
    const journey = await createTestJourney(owner, { title: 'No signal', steps: [step] });
    await signInAndOpenJourney(page, reader, journey.journeyId);
    const moreButton = page.getByTestId(journeyLineTestIds.stepMenuButton(step.stepId));
    const saveMenuItem = page.getByTestId(journeyTestIds.detail.stepMenuSave);

    await moreButton.click();
    const releaseFirestoreWrites = await holdFirestoreWrites(page);
    await saveMenuItem.click();
    await expect(page.getByTestId(testIds.common.toast)).toBeVisible();
    await moreButton.click();
    await expect(saveMenuItem).toHaveAccessibleName('Save');

    const lateWrite = page.waitForResponse(FIRESTORE_COMMITS);
    releaseFirestoreWrites();
    const savedStepPath = `users/${reader.userId}/savedSteps/${step.stepId}`;
    await lateWrite;
    // Long enough for the late save and the undo behind it to arrive.
    await page.waitForTimeout(3000);
    expect(await isDocumentStored(savedStepPath)).toBe(false);
  });

  test('a delete that gets stuck closes its question and says so', async ({ page }) => {
    test.slow();
    const owner = await createTestPerson('Dora Delayed');
    const step = createTestStep('Not gone yet', hoursAgo(3));
    const journey = await createTestJourney(owner, { title: 'Stuck halfway', steps: [step] });
    // Comments and likes are deleted first, in a write that can get stuck.
    await writeDocuments([
      { path: `posts/${step.stepId}/likes/${owner.userId}`, data: { userId: owner.userId } },
    ]);
    await signInAndOpenJourney(page, owner, journey.journeyId);
    await page.getByTestId(journeyTestIds.detail.menuButton).click();
    await page.getByTestId(journeyTestIds.detail.menuDelete).click();
    const deleteDialog = page.getByTestId(testIds.common.confirmDialog);
    await expect(deleteDialog).toBeVisible();

    await holdFirestoreWrites(page);
    await deleteDialog.getByTestId(testIds.common.confirmButton).click();

    await expect(page.getByTestId(testIds.common.toast)).toBeVisible({ timeout: 40_000 });
    await expect(deleteDialog).toBeHidden();
  });
});
