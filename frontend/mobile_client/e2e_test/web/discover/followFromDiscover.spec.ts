import type { Page } from '@playwright/test';
import { discoverTestIds, searchTestIds } from '../../../src/components/discover/discoverTestIds';
import { testIds } from '../../../src/constants/testIds';
import { signIn } from '../helpers/signIn';
import { expect, test } from './support/discoverTest';
import { refuseFirestoreWrites } from './support/firestoreNetwork';
import { chooseCategory, openDiscover, openSearch, openSearchTab, searchFor } from './support/screens';
import { createTestJourney, createUniqueWord, type TestPerson } from './support/testPeople';
import { t } from './support/translate';

const getFollowButton = (page: Page, person: TestPerson) =>
  page.getByTestId(discoverTestIds.followButton(person.id));

test('a follow made in Discover is still there after a reload', async ({ page, addTestPerson }) => {
  const viewer = await addTestPerson('Follow Viewer');
  const author = await addTestPerson(`${createUniqueWord()} Author`);
  const followedJourney = await createTestJourney({
    owner: author,
    title: 'A career journey',
    category: 'career',
    stepContents: ['First day.'],
  });
  await signIn(page, viewer.credentials);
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
  await expect(page.getByTestId(discoverTestIds.journey(followedJourney.id))).toBeAttached();
  await expect(page.getByTestId(discoverTestIds.person(author.id))).toHaveCount(0);

  await openSearch(page);
  await searchFor(page, author.displayName);
  await openSearchTab(page, 'people');
  await expect(page.getByTestId(searchTestIds.followButton(author.id))).toHaveText(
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
  await signIn(page, viewer.credentials);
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
