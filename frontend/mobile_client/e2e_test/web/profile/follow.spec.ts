import { expect, test } from '@playwright/test';
import { followTestIds } from '../../../src/components/profile/follow/followTestIds';
import { testIds } from '../../../src/constants/testIds';
import { collectConsoleErrors } from '../support/consoleErrors';
import {
  FIRESTORE_COMMITS,
  FIRESTORE_LISTEN_REQUESTS,
  FIRESTORE_TRANSACTION_READS,
  refuseFirestoreWrites,
} from '../support/firestoreConnection';
import { seededPeople } from '../support/seededPeople';
import { signIn } from '../support/signIn';
import {
  confirmUnfollow,
  getFollowButton,
  getOnTopScreen,
  getPersonLink,
  openFollowList,
  readFollowTotals,
  restoreTheosFollows,
} from './helpers/followListPage';

// All tests share Theo's follows, so they take turns. Each loads several pages.
test.describe.configure({ mode: 'default', timeout: 4 * 60 * 1000 });

test.beforeEach(async ({ page }) => {
  await signIn(page, seededPeople.theo);
  await restoreTheosFollows(page);
});

test.afterAll(async ({ browser }) => {
  const page = await browser.newPage();
  await signIn(page, seededPeople.theo);
  await restoreTheosFollows(page);
  await page.close();
});

test('following and unfollowing moves both people’s counts and survives a reload', async ({
  page,
}) => {
  const consoleErrors = collectConsoleErrors(page);
  await openFollowList(page, seededPeople.theo.userId, 'following');
  const theosTotals = await readFollowTotals(page);
  await openFollowList(page, seededPeople.sofia.userId, 'followers');
  const sofiasTotals = await readFollowTotals(page);

  await openFollowList(page, seededPeople.priya.userId, 'following');
  const sofiasButton = getFollowButton(page, seededPeople.sofia.userId);
  await expect(sofiasButton).toHaveAccessibleName('Follow Sofia Reyes');
  const followSaved = page.waitForResponse(FIRESTORE_COMMITS);
  await sofiasButton.click();
  await expect(sofiasButton).toHaveText('Following');
  await expect(sofiasButton).toHaveAccessibleName('Following Sofia Reyes. Unfollow');
  await followSaved;

  await openFollowList(page, seededPeople.theo.userId, 'following');
  await expect(getFollowButton(page, seededPeople.sofia.userId)).toHaveText('Following');
  expect(await readFollowTotals(page)).toEqual({
    ...theosTotals,
    following: theosTotals.following + 1,
  });
  await openFollowList(page, seededPeople.sofia.userId, 'followers');
  await expect(getPersonLink(page, seededPeople.theo.userId)).toBeVisible();
  expect(await readFollowTotals(page)).toEqual({
    ...sofiasTotals,
    followers: sofiasTotals.followers + 1,
  });

  await openFollowList(page, seededPeople.theo.userId, 'following');
  const unfollowSaved = page.waitForResponse(FIRESTORE_COMMITS);
  await getFollowButton(page, seededPeople.sofia.userId).click();
  await expect(page.getByText('Unfollow @sofiareyes?')).toBeVisible();
  await confirmUnfollow(page);
  // The row stays, so a slip can be undone, but it no longer counts.
  await expect(getFollowButton(page, seededPeople.sofia.userId)).toHaveText('Follow');
  expect(await readFollowTotals(page)).toEqual(theosTotals);
  await unfollowSaved;

  await openFollowList(page, seededPeople.theo.userId, 'following');
  await expect(getPersonLink(page, seededPeople.sofia.userId)).toHaveCount(0);
  expect(await readFollowTotals(page)).toEqual(theosTotals);
  await openFollowList(page, seededPeople.sofia.userId, 'followers');
  expect(await readFollowTotals(page)).toEqual(sofiasTotals);
  expect(consoleErrors).toEqual([]);
});

test('a follow on a profile moves its count and shows in the list behind it', async ({ page }) => {
  await openFollowList(page, seededPeople.priya.userId, 'following');
  await getPersonLink(page, seededPeople.sofia.userId).click();
  const followersStat = page.getByTestId(testIds.profile.followersCount);
  const profileButton = page.getByTestId(testIds.profile.followButton);
  await expect(followersStat).toHaveText(/\d/);
  const followersCount = Number.parseInt(await followersStat.innerText(), 10);

  const followSaved = page.waitForResponse(FIRESTORE_COMMITS);
  await profileButton.click();
  await expect(profileButton).toHaveText('Following');
  await expect(followersStat).toHaveText(`${followersCount + 1}Followers`);
  await followSaved;
  await page.goBack();
  await expect(getFollowButton(page, seededPeople.sofia.userId)).toHaveText('Following');

  await page.goto(`/user/${seededPeople.sofia.userId}`);
  await expect(followersStat).toHaveText(`${followersCount + 1}Followers`);
  const unfollowSaved = page.waitForResponse(FIRESTORE_COMMITS);
  await profileButton.click();
  await confirmUnfollow(page);
  await expect(profileButton).toHaveText('Follow');
  await expect(followersStat).toHaveText(`${followersCount}Followers`);
  await unfollowSaved;

  await page.reload();
  await expect(profileButton).toHaveText('Follow');
  await expect(followersStat).toHaveText(`${followersCount}Followers`);
});

test('cancelling the sheet keeps following', async ({ page }) => {
  await openFollowList(page, seededPeople.theo.userId, 'following');
  const marcusButton = getFollowButton(page, seededPeople.marcus.userId);

  await marcusButton.click();
  await page.getByTestId(followTestIds.cancelUnfollowButton).click();

  await expect(page.getByTestId(followTestIds.unfollowSheet)).toBeHidden();
  await expect(marcusButton).toHaveText('Following');
});

test('a refused follow and a refused unfollow go back with a toast', async ({ page }) => {
  await openFollowList(page, seededPeople.priya.userId, 'following');
  await refuseFirestoreWrites(page);

  await getFollowButton(page, seededPeople.sofia.userId).click();
  await expect(page.getByTestId(testIds.common.toast)).toContainText('Couldn’t follow @sofiareyes');
  await expect(getFollowButton(page, seededPeople.sofia.userId)).toHaveText('Follow');

  await openFollowList(page, seededPeople.theo.userId, 'following');
  const totals = await readFollowTotals(page);
  await getFollowButton(page, seededPeople.marcus.userId).click();
  await confirmUnfollow(page);
  await expect(page.getByTestId(testIds.common.toast)).toContainText(
    'Couldn’t unfollow @marcusbell',
  );
  await expect(getFollowButton(page, seededPeople.marcus.userId)).toHaveText('Following');
  expect(await readFollowTotals(page)).toEqual(totals);
});

test('taps during a slow save end with what was tapped last', async ({ page }) => {
  await openFollowList(page, seededPeople.priya.userId, 'following');
  const commitUrls: string[] = [];
  let letFirstCommitThrough = () => {};
  const firstCommitMayPass = new Promise<void>((resolve) => {
    letFirstCommitThrough = resolve;
  });
  await page.route(FIRESTORE_COMMITS, async (route) => {
    commitUrls.push(route.request().url());
    await firstCommitMayPass;
    await route.continue();
  });
  const sofiasButton = getFollowButton(page, seededPeople.sofia.userId);

  await sofiasButton.click();
  await expect.poll(() => commitUrls.length).toBe(1);
  await sofiasButton.click();
  await confirmUnfollow(page);
  await sofiasButton.click();
  await expect(sofiasButton).toHaveText('Following');
  await sofiasButton.click();
  await confirmUnfollow(page);
  await expect(sofiasButton).toHaveText('Follow');
  // Nothing may overtake the first request.
  expect(commitUrls).toHaveLength(1);

  const firstSaved = page.waitForResponse(FIRESTORE_COMMITS);
  letFirstCommitThrough();
  await firstSaved;
  await page.waitForResponse(FIRESTORE_COMMITS);
  expect(commitUrls).toHaveLength(2);

  await expect(sofiasButton).toHaveText('Follow');
  await openFollowList(page, seededPeople.priya.userId, 'following');
  await expect(sofiasButton).toHaveText('Follow');
});

test('a list opened while a follow is being saved already shows it', async ({ page }) => {
  await openFollowList(page, seededPeople.priya.userId, 'following');
  await getPersonLink(page, seededPeople.sofia.userId).click();
  let letFollowThrough = () => {};
  const followMayPass = new Promise<void>((resolve) => {
    letFollowThrough = resolve;
  });
  // Reads wait for a running commit anyway, so the moment before it is the risky one.
  await page.route(FIRESTORE_TRANSACTION_READS, async (route) => {
    await followMayPass;
    await route.continue();
  });
  const followSaved = page.waitForResponse(FIRESTORE_COMMITS);
  await getOnTopScreen(page, testIds.profile.followButton).click();

  // Within the app, because a new page load would end the running save.
  await getOnTopScreen(page, testIds.profile.followersCount).click();
  await getOnTopScreen(page, followTestIds.personLink(seededPeople.priya.userId)).click();
  await getOnTopScreen(page, testIds.profile.followingCount).click();
  const sofiasButton = getOnTopScreen(page, followTestIds.followButton(seededPeople.sofia.userId));
  await expect(sofiasButton).toHaveText('Following');

  letFollowThrough();
  await followSaved;
  await expect(sofiasButton).toHaveText('Following');
});

test('my own row leads back to the one Profile tab', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId(testIds.navigation.profileTab).click();
  await getOnTopScreen(page, testIds.profile.followingCount).click();
  await getOnTopScreen(page, followTestIds.personLink(seededPeople.priya.userId)).click();
  await getOnTopScreen(page, testIds.profile.followersCount).click();
  await getOnTopScreen(page, followTestIds.personLink(seededPeople.theo.userId)).click();

  await expect(page).toHaveURL(/\/profile$/);
  // A second set of tabs would stay hidden below the first one.
  await expect(page.getByTestId(testIds.navigation.profileTab)).toHaveCount(1);
  await expect(getOnTopScreen(page, testIds.profile.editButton)).toBeVisible();
});

test('following nobody shows the empty text, which leads to Discover', async ({ page }) => {
  await openFollowList(page, seededPeople.theo.userId, 'following');
  const priyaSaved = page.waitForResponse(FIRESTORE_COMMITS);
  await getFollowButton(page, seededPeople.priya.userId).click();
  await confirmUnfollow(page);
  await priyaSaved;
  const marcusSaved = page.waitForResponse(FIRESTORE_COMMITS);
  await getFollowButton(page, seededPeople.marcus.userId).click();
  await confirmUnfollow(page);
  await marcusSaved;
  await expect(page.getByTestId(followTestIds.followingTab)).toHaveText('Following 0');

  await openFollowList(page, seededPeople.theo.userId, 'following');
  await expect(page.getByText('Not following anyone yet')).toBeVisible();
  await page.getByRole('button', { name: 'Find People' }).click();
  await expect(page).toHaveURL(/\/discover$/);
});

test('the tab in the address opens first, and both tabs show their people', async ({ page }) => {
  await openFollowList(page, seededPeople.priya.userId, 'followers');
  await expect(page.getByTestId(followTestIds.followersTab)).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.getByText('@priya_nair', { exact: true })).toBeVisible();
  await expect(getPersonLink(page, seededPeople.sofia.userId)).toBeVisible();
  // My own row has no button.
  await expect(getPersonLink(page, seededPeople.theo.userId)).toBeVisible();
  await expect(getFollowButton(page, seededPeople.theo.userId)).toHaveCount(0);

  await page.getByTestId(followTestIds.followingTab).click();
  await expect(getPersonLink(page, seededPeople.jamie.userId)).toBeVisible();
  await expect(getPersonLink(page, seededPeople.theo.userId)).toHaveCount(0);

  await getPersonLink(page, seededPeople.jamie.userId).click();
  await expect(page).toHaveURL(new RegExp(`/user/${seededPeople.jamie.userId}$`));
});

test('a list without followers says so', async ({ page }) => {
  // Every seeded person has a follower, so the question to the server is changed:
  // it asks for the followers of somebody who does not exist.
  await page.route(FIRESTORE_LISTEN_REQUESTS, async (route) => {
    const postData = route
      .request()
      .postData()
      ?.replace(
        /(followingId.{0,120}?stringValue.{0,20}?)demoseed-(theo|sofia)/,
        '$1demoseed-nobody',
      );
    await route.continue({ postData });
  });

  await openFollowList(page, seededPeople.theo.userId, 'followers');
  await expect(page.getByText('No followers yet')).toBeVisible();
  await expect(page.getByText('When someone follows you, you will see them here.')).toBeVisible();

  await openFollowList(page, seededPeople.sofia.userId, 'followers');
  await expect(page.getByText('No followers yet')).toBeVisible();
  await expect(page.getByText('When someone follows you, you will see them here.')).toBeHidden();
});

test('a list that does not load can be tried again', async ({ page }) => {
  await page.route(FIRESTORE_LISTEN_REQUESTS, (route) => route.abort());
  await page.goto(`/follow-list/${seededPeople.priya.userId}?tab=following`);
  await expect(page.getByText('Couldn’t load this list')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId(followTestIds.followersTab)).toBeVisible();

  await page.unroute(FIRESTORE_LISTEN_REQUESTS);
  await page.getByTestId(testIds.common.retryButton).click();
  await expect(getPersonLink(page, seededPeople.jamie.userId)).toBeVisible({ timeout: 30_000 });
});
