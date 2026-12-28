import { createTestIds } from '../../../src/components/create/createTestIds';
import { homeTestIds } from '../../../src/components/home/homeTestIds';
import { testIds } from '../../../src/constants/testIds';
import { signIn } from '../helpers/signIn';
import { openFollowingTab } from './support/feedScreen';
import { expect, test } from './support/feedTest';

test('Relate opens New Step with that step as the inspiration', async ({
  page,
  feedData,
  follower,
  author,
  authorStep,
}) => {
  await feedData.createJourney(follower);
  await signIn(page, follower);
  await openFollowingTab(page);

  await page.getByTestId(testIds.feed.relateButton(authorStep.stepId)).click();

  await expect(page.getByTestId(createTestIds.modal)).toBeVisible();
  const quote = page.getByTestId(createTestIds.inspirationQuote);
  await expect(quote).toContainText(`Inspired by ${author.displayName}`);
  await expect(quote).toContainText(authorStep.content);
});

test('the next step button on Home opens New Step without an inspiration', async ({
  page,
  feedData,
  follower,
}) => {
  await feedData.createJourney(follower);
  await signIn(page, follower);

  await page.getByTestId(homeTestIds.ownJourney.nextStep).click();

  await expect(page.getByTestId(createTestIds.modal)).toBeVisible();
  await expect(page.getByTestId(createTestIds.addInspirationButton)).toBeVisible();
  await expect(page.getByTestId(createTestIds.inspirationQuote)).toHaveCount(0);
});
