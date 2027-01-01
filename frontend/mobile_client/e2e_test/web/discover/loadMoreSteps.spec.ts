import { discoverTestIds } from '../../../src/components/discover/discoverTestIds';
import { signIn } from '../support/signIn';
import { expect, test } from './helpers/discoverTest';
import { chooseCategory, openDiscover } from './helpers/screens';
import { createTestJourney } from './helpers/testJourneys';

// More than one page, which holds 20 steps.
const STEPS_COUNT = 25;

test('scrolling down a category loads more steps', async ({ page, addTestPerson }) => {
  const author = await addTestPerson('Many Steps Author');
  const { stepIds } = await createTestJourney({
    owner: author,
    title: 'A long journey',
    category: 'career',
    stepContents: Array.from({ length: STEPS_COUNT }, (_, index) => `Step number ${index + 1}.`),
  });
  await signIn(page);
  await openDiscover(page);
  await chooseCategory(page, 'career');

  const newestStep = page.getByTestId(discoverTestIds.step(stepIds[0]));
  const oldestStep = page.getByTestId(discoverTestIds.step(stepIds[STEPS_COUNT - 1]));
  await expect(newestStep).toBeAttached();
  await expect(oldestStep).toHaveCount(0);

  await page.getByTestId(discoverTestIds.content).hover();
  await expect(async () => {
    await page.mouse.wheel(0, 2000);
    await expect(oldestStep).toBeInViewport({ timeout: 500 });
  }).toPass({ timeout: 30_000 });
});
