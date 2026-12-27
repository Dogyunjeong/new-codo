import { expect, type Locator, type Page } from '@playwright/test';
import { followTestIds } from '../../../src/components/profile/follow/followTestIds';

/** The only seeded person these tests change follows for. */
export const THEO_CREDENTIALS = { email: 'theo@example.com', password: 'password123' };

export const USER_IDS = {
  jamie: 'demoseed-jamie',
  priya: 'demoseed-priya',
  marcus: 'demoseed-marcus',
  sofia: 'demoseed-sofia',
  theo: 'demoseed-theo',
} as const;

type FollowListTab = 'following' | 'followers';

/** Following and unfollowing are transactions, which end in a commit request. */
export const FOLLOW_COMMIT_URL = /documents:commit/;

/** The read a following or unfollowing starts with. Screens read in another way. */
export const FOLLOW_READ_URL = /documents:batchGet/;

export const FIRESTORE_LISTEN_URL = /Firestore\/Listen\/channel/;

/** Screens lower in the stack stay in the page, hidden, with the same test ids. */
export const getOnTopScreen = (page: Page, testId: string): Locator =>
  page.getByTestId(testId).and(page.locator(':visible'));

export const getFollowButton = (page: Page, userId: string): Locator =>
  page.getByTestId(followTestIds.followButton(userId));

export const getPersonLink = (page: Page, userId: string): Locator =>
  page.getByTestId(followTestIds.personLink(userId));

export const openFollowList = async (
  page: Page,
  userId: string,
  tab: FollowListTab,
): Promise<void> => {
  await page.goto(`/follow-list/${userId}?tab=${tab}`);
  // Only loaded lists have numbers in their tabs.
  await expect(page.getByTestId(followTestIds.followingTab)).toHaveText(/\d/);
};

const readTotal = async (page: Page, tabTestId: string): Promise<number> => {
  const label = await page.getByTestId(tabTestId).innerText();
  return Number(label.replace(/\D/g, ''));
};

export const readFollowTotals = async (page: Page) => ({
  following: await readTotal(page, followTestIds.followingTab),
  followers: await readTotal(page, followTestIds.followersTab),
});

export const confirmUnfollow = async (page: Page): Promise<void> => {
  await page.getByTestId(followTestIds.confirmUnfollowButton).click();
  await expect(page.getByTestId(followTestIds.unfollowSheet)).toBeHidden();
};

const toggleFollow = async (page: Page, userId: string, isFollowing: boolean): Promise<void> => {
  await getFollowButton(page, userId).click();

  if (isFollowing) {
    await confirmUnfollow(page);
  }
};

/** Changes the follow only when needed, and waits until it is saved. */
const ensureFollowing = async (
  page: Page,
  userId: string,
  wantedIsFollowing: boolean,
): Promise<void> => {
  const isFollowing = (await getFollowButton(page, userId).innerText()) === 'Following';

  if (isFollowing === wantedIsFollowing) {
    return;
  }

  const saved = page.waitForResponse((response) => FOLLOW_COMMIT_URL.test(response.url()));
  await toggleFollow(page, userId, isFollowing);
  expect((await saved).ok()).toBe(true);
};

/** The seeded state: Theo follows Priya and Marcus, but not Sofia. */
export const restoreTheosFollows = async (page: Page): Promise<void> => {
  await openFollowList(page, USER_IDS.jamie, 'following');
  await ensureFollowing(page, USER_IDS.priya, true);
  await ensureFollowing(page, USER_IDS.marcus, true);
  await openFollowList(page, USER_IDS.priya, 'following');
  await ensureFollowing(page, USER_IDS.sofia, false);
};
