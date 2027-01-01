import { discoverTestIds, searchTestIds } from '../../../src/components/discover/discoverTestIds';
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

/** One public and one private journey that the same words would find. */
const createPublicAndPrivateJourney = async (owner: TestPerson, sharedWord: string) => {
  const sharedDetails = {
    owner,
    category: 'career' as const,
    stepContents: ['One step.'],
    hashtags: [`#${sharedWord}`],
  };
  const [publicJourney, privateJourney] = await Promise.all([
    createTestJourney({ ...sharedDetails, title: `${sharedWord} public` }),
    createTestJourney({ ...sharedDetails, title: `${sharedWord} private`, isPrivate: true }),
  ]);

  return { publicJourney, privateJourney };
};

test('a private journey of somebody else is not in Discover', async ({ page, addTestPerson }) => {
  const author = await addTestPerson('Private Author');
  const { publicJourney, privateJourney } = await createPublicAndPrivateJourney(
    author,
    createUniqueWord(),
  );
  await signIn(page);
  await openDiscover(page);

  await chooseCategory(page, 'career');

  await expect(page.getByTestId(discoverTestIds.journey(publicJourney.journeyId))).toBeAttached();
  await expect(page.getByTestId(discoverTestIds.step(publicJourney.stepIds[0]))).toBeAttached();
  await expect(page.getByTestId(discoverTestIds.journey(privateJourney.journeyId))).toHaveCount(0);
  await expect(page.getByTestId(discoverTestIds.step(privateJourney.stepIds[0]))).toHaveCount(0);
});

test('a private journey of somebody else is not in Search', async ({ page, addTestPerson }) => {
  const sharedWord = createUniqueWord();
  const author = await addTestPerson('Private Author');
  const { publicJourney, privateJourney } = await createPublicAndPrivateJourney(author, sharedWord);
  await signIn(page);
  await openSearch(page);

  await searchFor(page, sharedWord);

  await expect(page.getByTestId(searchTestIds.journey(publicJourney.journeyId))).toBeVisible();
  await expect(page.getByTestId(searchTestIds.journey(privateJourney.journeyId))).toHaveCount(0);

  await openSearchTab(page, 'steps');
  await expect(page.getByTestId(searchTestIds.step(publicJourney.stepIds[0]))).toBeVisible();
  await expect(page.getByTestId(searchTestIds.step(privateJourney.stepIds[0]))).toHaveCount(0);
});
