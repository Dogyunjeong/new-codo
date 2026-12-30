import type { Page } from '@playwright/test';
import { discoverTestIds, searchTestIds } from '../../../src/components/discover/discoverTestIds';
import { testIds } from '../../../src/constants/testIds';
import { refuseFirestoreWrites } from '../support/firestoreConnection';
import { signIn } from '../support/signIn';
import type { TestPerson } from '../support/testPeople';
import { expect, test } from './helpers/discoverTest';
import {
  chooseCategory,
  openDiscover,
  openSearch,
  openSearchTab,
  searchFor,
} from './helpers/screens';
import { createTestJourney, createUniqueWord } from './helpers/testJourneys';
import { t } from './helpers/translate';

const getFollowButton = (page: Page, person: TestPerson) =>
  page.getByTestId(discoverTestIds.followButton(person.userId));

test('a follow made in Discover is still there after a reload', async ({ page, addTestPerson }) => {
  const viewer = await addTestPerson('Follow Viewer');
  const author = await addTestPerson(`${createUniqueWord()} Author`);
  const followedJourney = await createTestJourney({
    owner: author,
    title: 'A career journey',
    category: 'career',
    stepContents: ['First day.'],
  });
  await signIn(page, viewer);
  await openDiscover(page);
  await chooseCategory(page, 'career');

  const savedFollow = page.waitForResponse(/documents:commit/);
  await getFollowButton(page, author).click();
  // The row stays, so the follow can be undone at once.
  await expect(getFollowButton(page, author)).toHaveText(t('discover.following'));

  await savedFollow;

  await page.reload();
  await openDiscover(page);
  await chooseCategory(page, 'career');
  await expect(page.getByTestId(discoverTestIds.journey(followedJourney.journeyId))).toBeAttached();
  await expect(page.getByTestId(discoverTestIds.person(author.userId))).toHaveCount(0);

  await openSearch(page);
  await searchFor(page, author.displayName);
  await openSearchTab(page, 'people');
  await expect(page.getByTestId(searchTestIds.followButton(author.userId))).toHaveText(
    t('discover.following'),
  );
});

test('a refused follow changes back and says so', async ({ page, addTestPerson }) => {
  const viewer = await addTestPerson('Refused Viewer');
  const author = await addTestPerson('Refused Author');
  await createTestJourney({
    owner: author,
    title: 'Another career journey',
    category: 'career',
    stepContents: ['Second day.'],
  });
  await signIn(page, viewer);
  await openDiscover(page);
  await chooseCategory(page, 'career');
  await expect(getFollowButton(page, author)).toHaveText(t('discover.follow'));
  await refuseFirestoreWrites(page);

  await getFollowButton(page, author).click();

  await expect(page.getByTestId(testIds.common.toast)).toContainText(
    t('discover.followFailed', { name: author.displayName }),
  );
  await expect(getFollowButton(page, author)).toHaveText(t('discover.follow'));
});
