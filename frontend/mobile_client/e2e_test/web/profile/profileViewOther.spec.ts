import { expect, test } from '@playwright/test';
import { profileViewTestIds } from '../../../src/components/profile/view/profileViewTestIds';
import { testIds } from '../../../src/constants/testIds';
import { collectConsoleErrors } from '../support/consoleErrors';
import { seededPeople } from '../support/seededPeople';
import { signIn } from '../support/signIn';

test('another profile hides private journeys and the steps in them', async ({ page }) => {
  const consoleErrors = collectConsoleErrors(page);

  await signIn(page, seededPeople.sofia);
  await page.goto('/user/demoseed-jamie');

  await expect(page.getByTestId(profileViewTestIds.header)).toContainText('@jamiepark');
  await expect(page.getByTestId(testIds.profile.followButton)).toBeVisible();
  await expect(page.getByTestId(testIds.profile.editButton)).toHaveCount(0);
  await expect(page.getByTestId(testIds.profile.tabSelector)).toHaveCount(0);

  await expect(page.getByTestId(testIds.profile.journeyCard('demoseed-pottery'))).toBeVisible();
  await expect(
    page.getByTestId(testIds.profile.journeyCard('demoseed-letters-to-dad')),
  ).toHaveCount(0);

  // Jamie wrote 13 steps, 3 of them in a private journey. The number must not give them away.
  await expect(page.getByTestId(testIds.profile.postsCount)).toHaveText('10Steps');

  const list = page.getByTestId(profileViewTestIds.list);
  await expect(async () => {
    await list.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });
    // The oldest public step, so the whole list was drawn on the way down.
    await expect(
      page.getByTestId(profileViewTestIds.stepRow('demoseed-korean-alphabet')),
    ).toBeVisible({ timeout: 500 });
  }).toPass();
  await expect(page.getByText('Letters to Dad')).toHaveCount(0);
  await expect(
    page.locator(`[data-testid^="${profileViewTestIds.stepRow('demoseed-dad-')}"]`),
  ).toHaveCount(0);
  expect(consoleErrors).toEqual([]);
});

test('my own id shows my own profile', async ({ page }) => {
  await signIn(page, seededPeople.sofia);
  await page.goto(`/user/${seededPeople.sofia.userId}`);

  await expect(page.getByTestId(profileViewTestIds.displayName)).toHaveText('Sofia Reyes');
  await expect(page.getByTestId(testIds.profile.editButton)).toBeVisible();
  await expect(page.getByTestId(testIds.profile.tabSelector)).toBeVisible();
  await expect(page.getByTestId(testIds.profile.followButton)).toHaveCount(0);

  await page.getByTestId(profileViewTestIds.viewAllJourneysButton).click();
  await expect(page).toHaveURL(/\/journey$/);
  await expect(page.getByTestId(testIds.navigation.journeyTab)).toHaveCount(1);
});

test('an unknown id says so and leads back to Home', async ({ page }) => {
  await signIn(page, seededPeople.sofia);
  await page.goto('/user/nobody-has-this-id');

  const notFound = page.getByTestId(profileViewTestIds.notFound);
  await expect(notFound).toBeVisible();
  await expect(page.getByTestId(testIds.common.retryButton)).toHaveCount(0);

  await page.getByTestId(`${profileViewTestIds.notFound}-action-button`).click();
  await expect(page.getByTestId(testIds.navigation.homeTab)).toBeVisible();
  await expect(notFound).toHaveCount(0);
});
