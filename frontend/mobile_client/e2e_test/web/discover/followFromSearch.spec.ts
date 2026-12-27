import type { Page } from '@playwright/test';
import { discoverTestIds, searchTestIds } from '../../../src/components/discover/discoverTestIds';
import { testIds } from '../../../src/constants/testIds';
import { signIn } from '../helpers/signIn';
import { expect, test } from './support/discoverTest';
import { refuseFirestoreWrites } from './support/firestoreNetwork';
import { chooseCategory, openDiscover, openSearch, openSearchTab, searchFor } from './support/screens';
import {
  createTestJourney,
  createUniqueWord,
  followAsTestPerson,
  type TestPerson,
} from './support/testPeople';
import { t } from './support/translate';

interface FollowingPair {
  viewer: TestPerson;
  followedPerson: TestPerson;
}

const addFollowingPair = async (
  addTestPerson: (displayName: string) => Promise<TestPerson>,
): Promise<FollowingPair> => {
  const viewer = await addTestPerson('Unfollow Viewer');
  const followedPerson = await addTestPerson(`${createUniqueWord()} Followed`);
  await followAsTestPerson(viewer, followedPerson);

  return { viewer, followedPerson };
};

/** Expects Search to be open. */
const findPerson = async (page: Page, person: TestPerson) => {
  await searchFor(page, person.displayName);
  await openSearchTab(page, 'people');

  return page.getByTestId(searchTestIds.followButton(person.id));
};

test('unfollowing asks first, and is still so after a reload', async ({ page, addTestPerson }) => {
  const { viewer, followedPerson } = await addFollowingPair(addTestPerson);
  await signIn(page, viewer.credentials);
  await openSearch(page);
  const followButton = await findPerson(page, followedPerson);
  await expect(followButton).toHaveText(t('discover.following'));

  await followButton.click();
  await expect(page.getByTestId(testIds.common.confirmDialog)).toContainText(
    t('discover.unfollowDialog.title', { name: followedPerson.displayName }),
  );
  await page.getByTestId(testIds.common.cancelButton).click();
  await expect(page.getByTestId(testIds.common.confirmDialog)).toBeHidden();
  await expect(followButton).toHaveText(t('discover.following'));

  await followButton.click();
  const savedUnfollow = page.waitForResponse(/documents:commit/);
  await page.getByTestId(testIds.common.confirmButton).click();
  await expect(followButton).toHaveText(t('discover.follow'));
  await savedUnfollow;

  // The browser reopens Search itself.
  await page.reload();
  await findPerson(page, followedPerson);
  await expect(followButton).toHaveText(t('discover.follow'));
});

test('a refused unfollow changes back and says so', async ({ page, addTestPerson }) => {
  const { viewer, followedPerson } = await addFollowingPair(addTestPerson);
  await signIn(page, viewer.credentials);
  await openSearch(page);
  const followButton = await findPerson(page, followedPerson);
  await expect(followButton).toHaveText(t('discover.following'));
  await refuseFirestoreWrites(page);

  await followButton.click();
  await page.getByTestId(testIds.common.confirmButton).click();

  await expect(page.getByTestId(testIds.common.toast)).toContainText(
    t('discover.unfollowFailed', { name: followedPerson.displayName }),
  );
  await expect(followButton).toHaveText(t('discover.following'));
});

test('a follow made in Search also shows in Discover', async ({ page, addTestPerson }) => {
  const viewer = await addTestPerson('Follow Viewer');
  const author = await addTestPerson(`${createUniqueWord()} Author`);
  await createTestJourney({
    owner: author,
    title: 'Followed from Search',
    category: 'healing',
    stepContents: ['One step.'],
  });
  await signIn(page, viewer.credentials);
  await openDiscover(page);
  await chooseCategory(page, 'healing');
  const discoverFollowButton = page.getByTestId(discoverTestIds.followButton(author.id));
  await expect(discoverFollowButton).toHaveText(t('discover.follow'));
  await page.getByTestId(discoverTestIds.searchButton).click();

  const searchFollowButton = await findPerson(page, author);
  const savedFollow = page.waitForResponse(/documents:commit/);
  await searchFollowButton.click();
  await savedFollow;
  await page.getByTestId(searchTestIds.cancelButton).click();

  await expect(discoverFollowButton).toHaveText(t('discover.following'));
});
