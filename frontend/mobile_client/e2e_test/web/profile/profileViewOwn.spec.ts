import { expect, test } from '@playwright/test';
import { profileViewTestIds } from '../../../src/components/profile/view/profileViewTestIds';
import { testIds } from '../../../src/constants/testIds';
import { collectConsoleErrors } from '../helpers/consoleErrors';
import { signIn } from '../helpers/signIn';
import { createTestPerson, deleteTestPeople } from './blockingPeople';
import { openOwnProfile, readCount } from './profileViewData';

// Jamie, who only gets read here.
const JAMIE = 'users/demoseed-jamie';

test('my profile shows my real name, counts, tags and journeys', async ({ page, request }) => {
  const consoleErrors = collectConsoleErrors(page);

  await signIn(page);
  await openOwnProfile(page);

  await expect(page.getByTestId(profileViewTestIds.displayName)).toHaveText('Jamie Park');
  await expect(page.getByTestId(testIds.profile.username)).toHaveText('@jamiepark');
  await expect(page.getByTestId(testIds.profile.bio)).toContainText('Learning to go slower.');
  await expect(page.getByTestId(profileViewTestIds.tags)).toHaveText('HealingCreativityMindfulness');
  await expect(page.getByTestId(testIds.profile.postsCount)).toHaveText(
    `${await readCount(request, JAMIE, 'stepsCount')}Steps`,
  );
  // Other tests may follow Jamie at this moment, so compare with the count as it is now.
  await expect(async () => {
    await page.reload();
    await expect(page.getByTestId(testIds.profile.followersCount)).toHaveText(
      `${await readCount(request, JAMIE, 'followersCount')}Followers`,
      { timeout: 5000 },
    );
    await expect(page.getByTestId(testIds.profile.followingCount)).toHaveText(
      `${await readCount(request, JAMIE, 'followingCount')}Following`,
      { timeout: 5000 },
    );
  }).toPass();
  await expect(page.getByTestId(testIds.profile.journeyCard('demoseed-pottery'))).toBeVisible();
  await expect(
    page.getByTestId(testIds.profile.journeyCard('demoseed-letters-to-dad')),
  ).toBeAttached();
  expect(consoleErrors).toEqual([]);
});

test('Saved and Related show the right steps, under tabs that stay on top', async ({ page }) => {
  await signIn(page);
  await openOwnProfile(page);

  // My own steps are named by their kind. Saved steps of others are the cards of Home.
  await expect(
    page.getByTestId(testIds.timeline.stepCard('demoseed-burnout-slow-walk')),
  ).toBeAttached();
  await page.getByTestId(profileViewTestIds.saved).click();
  await expect(page.getByTestId(testIds.feed.postCard('demoseed-dev-got-the-job'))).toContainText(
    'Marcus Bell',
  );
  await expect(
    page.getByTestId(profileViewTestIds.stepRow('demoseed-run-river-path')),
  ).toContainText('Sofia Reyes');
  await expect(
    page.getByTestId(profileViewTestIds.stepRow('demoseed-burnout-slow-walk')),
  ).toHaveCount(0);

  await page.getByTestId(profileViewTestIds.related).click();
  await expect(
    page.getByTestId(profileViewTestIds.stepRow('demoseed-pottery-first-mug')),
  ).toContainText('Inspired by @theo_lindqvist');
  await expect(
    page.getByTestId(profileViewTestIds.stepRow('demoseed-burnout-ten-minutes')),
  ).toContainText('Inspired by @priya_nair');
  await expect(
    page.locator(`[data-testid^="${profileViewTestIds.stepRow('')}"]`),
  ).toHaveCount(2);

  const tabs = page.getByTestId(testIds.profile.tabSelector);
  await page.getByTestId(profileViewTestIds.list).evaluate((list) => {
    list.scrollTop = list.scrollHeight;
  });
  await expect(page.getByTestId(testIds.profile.header)).not.toBeInViewport();
  await expect(tabs).toBeInViewport();
  await expect.poll(async () => (await tabs.boundingBox())?.y).toBe(0);
});

test('the parts of my profile lead to their screens', async ({ page }) => {
  await signIn(page);
  await openOwnProfile(page);

  await page.getByTestId(profileViewTestIds.viewAllJourneysButton).click();
  await expect(page).toHaveURL(/\/journey$/);
  await expect(page.getByTestId(testIds.navigation.journeyTab)).toHaveCount(1);

  await page.getByTestId(testIds.navigation.profileTab).click();
  await page.getByTestId(testIds.profile.followersCount).click();
  await expect(page).toHaveURL(/\/follow-list\/demoseed-jamie\?tab=followers$/);
  await page.goBack();

  await page.getByTestId(testIds.profile.editButton).click();
  await expect(page).toHaveURL(/\/edit-profile$/);
  await page.goBack();

  await page.getByTestId(testIds.profile.settingsButton).click();
  await expect(page).toHaveURL(/\/settings$/);
});

test('a new person sees zeros and a way to start in every part', async ({ page, request }) => {
  const newPerson = await createTestPerson(request, 'Robin Vale');

  try {
    await signIn(page, newPerson.credentials);
    await openOwnProfile(page);

    await expect(page.getByTestId(testIds.profile.postsCount)).toHaveText('0Steps');
    await expect(page.getByTestId(testIds.profile.followersCount)).toHaveText('0Followers');
    await expect(page.getByTestId(profileViewTestIds.addBioButton)).toBeVisible();
    await expect(page.getByTestId(profileViewTestIds.tags)).toHaveCount(0);
    await expect(page.getByTestId(profileViewTestIds.viewAllJourneysButton)).toHaveCount(0);
    await expect(page.getByTestId(profileViewTestIds.emptyJourneys)).toContainText(
      'No journeys yet',
    );

    const emptySteps = page.getByTestId(profileViewTestIds.emptySteps);
    await expect(emptySteps).toContainText('No steps yet');
    await page.getByTestId(profileViewTestIds.related).click();
    await expect(emptySteps).toContainText('No related steps yet');
    await page.getByTestId(profileViewTestIds.saved).click();
    await expect(emptySteps).toContainText('Nothing saved yet');

    await page.getByTestId(`${profileViewTestIds.emptySteps}-action-button`).click();
    await expect(page).toHaveURL(/\/discover$/);
  } finally {
    await deleteTestPeople(request, [newPerson]);
  }
});

test('a tab that cannot load says so instead of looking empty', async ({ page, context }) => {
  await signIn(page);
  await openOwnProfile(page);

  await context.setOffline(true);
  await page.getByTestId(profileViewTestIds.related).click();
  // Firestore tries for ten seconds before it gives up.
  await expect(page.getByTestId(profileViewTestIds.stepsLoadError)).toBeVisible({ timeout: 45_000 });

  await context.setOffline(false);
  // Home, behind Profile, can have a retry button too.
  await page
    .getByTestId(profileViewTestIds.stepsLoadError)
    .getByTestId(testIds.common.retryButton)
    .click();
  await expect(
    page.getByTestId(profileViewTestIds.stepRow('demoseed-pottery-first-mug')),
  ).toBeVisible({ timeout: 45_000 });
});
