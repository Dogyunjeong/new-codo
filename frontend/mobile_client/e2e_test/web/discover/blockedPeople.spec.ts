import { discoverTestIds, searchTestIds } from '../../../src/components/discover/discoverTestIds';
import { profileViewTestIds } from '../../../src/components/profile/view/profileViewTestIds';
import { testIds } from '../../../src/constants/testIds';
import { signIn } from '../helpers/signIn';
import { expect, test } from './support/discoverTest';
import {
  chooseCategory,
  openDiscover,
  openSearch,
  openSearchTab,
  searchFor,
} from './support/screens';
import { seededJourneys } from './support/seedIds';
import {
  blockAsTestPerson,
  createTestJourney,
  createUniqueWord,
  type TestPerson,
} from './support/testPeople';

const BLOCK_DIRECTIONS = [
  {
    name: 'somebody I blocked',
    block: (viewer: TestPerson, author: TestPerson) => blockAsTestPerson(viewer.id, author.id),
  },
  {
    name: 'somebody who blocked me',
    block: (viewer: TestPerson, author: TestPerson) => blockAsTestPerson(author.id, viewer.id),
  },
];

const createAuthorWithJourney = async (
  addTestPerson: (displayName: string) => Promise<TestPerson>,
) => {
  const word = createUniqueWord();
  const author = await addTestPerson(`${word} Author`);
  const journey = await createTestJourney({
    owner: author,
    title: `${word} journey`,
    category: 'health',
    stepContents: ['One step.'],
    hashtags: [`#${word}`],
  });

  return { word, author, journey };
};

BLOCK_DIRECTIONS.forEach(({ name, block }) => {
  test(`${name} is not in Discover or Search`, async ({ page, addTestPerson }) => {
    const viewer = await addTestPerson('Block Viewer');
    const { word, author, journey } = await createAuthorWithJourney(addTestPerson);
    await block(viewer, author);
    await signIn(page, viewer.credentials);

    await openDiscover(page);
    await chooseCategory(page, 'health');
    await expect(page.getByTestId(discoverTestIds.journey(seededJourneys.sofiaRunning))).toBeVisible();
    await expect(page.getByTestId(discoverTestIds.journey(journey.id))).toHaveCount(0);
    await expect(page.getByTestId(discoverTestIds.person(author.id))).toHaveCount(0);
    await expect(page.getByTestId(discoverTestIds.step(journey.stepIds[0]))).toHaveCount(0);

    await openSearch(page);
    await searchFor(page, word);
    await expect(page.getByTestId(searchTestIds.emptyState)).toBeVisible();
    await openSearchTab(page, 'people');
    await expect(page.getByTestId(searchTestIds.emptyState)).toBeVisible();
    await openSearchTab(page, 'steps');
    await expect(page.getByTestId(searchTestIds.emptyState)).toBeVisible();
  });
});

test('somebody blocked on their profile is gone from Search and Discover on return', async ({
  page,
  addTestPerson,
}) => {
  const viewer = await addTestPerson('Block Viewer');
  const { word, author, journey } = await createAuthorWithJourney(addTestPerson);
  await signIn(page, viewer.credentials);
  await openDiscover(page);
  await chooseCategory(page, 'health');
  await expect(page.getByTestId(discoverTestIds.journey(journey.id))).toBeAttached();
  await page.getByTestId(discoverTestIds.searchButton).click();
  await searchFor(page, word);
  await openSearchTab(page, 'people');
  await page.getByTestId(searchTestIds.person(author.id)).click();
  await expect(page).toHaveURL(new RegExp(`/user/${author.id}`));
  // A profile that still loads is asking for blocks too, and Firestore would answer the question
  // after the return with that older answer. A person can only block once the profile is there.
  await expect(page.getByTestId(testIds.profile.journeyCard(journey.id))).toBeVisible();
  await expect(page.getByTestId(profileViewTestIds.stepRow(journey.stepIds[0]))).toBeVisible();

  // Blocked behind the app's back, so this test does not depend on the profile screen.
  await blockAsTestPerson(viewer.id, author.id);
  await page.goBack();

  await expect(page.getByTestId(searchTestIds.emptyState)).toBeVisible();
  await page.getByTestId(searchTestIds.cancelButton).click();
  await expect(page.getByTestId(discoverTestIds.journey(seededJourneys.sofiaRunning))).toBeVisible();
  await expect(page.getByTestId(discoverTestIds.journey(journey.id))).toHaveCount(0);
  await expect(page.getByTestId(discoverTestIds.step(journey.stepIds[0]))).toHaveCount(0);
});
