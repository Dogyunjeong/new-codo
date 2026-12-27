import { expect, test } from '@playwright/test';
import { blockingTestIds } from '../../../src/components/profile/blocking/blockingTestIds';
import { settingsTestIds } from '../../../src/components/profile/settings/settingsTestIds';
import { testIds } from '../../../src/constants/testIds';
import { collectConsoleErrors } from '../helpers/consoleErrors';
import { signIn } from '../helpers/signIn';
import {
  createTestBlock,
  createTestPerson,
  deleteTestPeople,
  doesDocumentExist,
  getBlockPath,
  type TestPerson,
} from './blockingPeople';
import { FIRESTORE_LISTEN_URL, FOLLOW_COMMIT_URL } from './followHelpers';

const HOUR_IN_MS = 60 * 60 * 1000;

let me: TestPerson;
let mike: TestPerson;
let sam: TestPerson;

test.beforeEach(async ({ page, request }) => {
  me = await createTestPerson(request, 'Robin Vale');
  mike = await createTestPerson(request, 'Mike Torres');
  sam = await createTestPerson(request, 'Sam Rivera');
  // Mike was blocked last, so he comes first.
  await createTestBlock(request, me, sam, new Date(Date.now() - HOUR_IN_MS));
  await createTestBlock(request, me, mike);
  await signIn(page, me.credentials);
});

test.afterEach(async ({ request }) => {
  await deleteTestPeople(request, [me, mike, sam]);
});

test('Settings leads to the list, where I can unblock everyone', async ({ page, request }) => {
  const consoleErrors = collectConsoleErrors(page);
  await page.goto('/settings');
  await page.getByTestId(settingsTestIds.blockedPeopleRow).click();
  await expect(page).toHaveURL(/\/blocked-people$/);

  const unblockMike = page.getByTestId(blockingTestIds.unblockButton(mike.userId));
  const unblockSam = page.getByTestId(blockingTestIds.unblockButton(sam.userId));
  await expect(unblockMike).toHaveAccessibleName('Unblock Mike Torres');
  await expect(page.getByTestId(/^unblock-button-/)).toHaveCount(2);
  await expect(page.getByTestId(/^unblock-button-/).first()).toHaveAccessibleName(
    'Unblock Mike Torres',
  );

  await unblockMike.click();
  await expect(page.getByText('Unblock Mike Torres?')).toBeVisible();
  await page.getByTestId(testIds.common.cancelButton).click();
  await expect(page.getByTestId(blockingTestIds.unblockDialog)).toHaveCount(0);
  await expect(unblockMike).toBeVisible();

  await unblockMike.click();
  await page.getByTestId(testIds.common.confirmButton).click();
  await expect(unblockMike).toHaveCount(0);
  await expect(page.getByTestId(testIds.common.toast)).toContainText('You unblocked Mike Torres');
  await expect(page.getByTestId(blockingTestIds.personRow(sam.userId))).toBeFocused();
  expect(await doesDocumentExist(request, getBlockPath(me, mike))).toBe(false);

  await page.reload();
  await expect(unblockSam).toBeVisible();
  await expect(unblockMike).toHaveCount(0);

  await unblockSam.click();
  await page.getByTestId(testIds.common.confirmButton).click();
  await expect(page.getByTestId(blockingTestIds.empty)).toContainText('You haven’t blocked anyone');
  await expect(page.getByTestId(testIds.common.toast)).toContainText('You unblocked Sam Rivera');

  await page.reload();
  await expect(page.getByTestId(blockingTestIds.empty)).toBeVisible();
  expect(consoleErrors).toEqual([]);
});

test('a refused unblock brings the row back in its place', async ({ page, request }) => {
  await page.goto('/blocked-people');
  await expect(page.getByTestId(/^unblock-button-/)).toHaveCount(2);
  await page.route(FOLLOW_COMMIT_URL, (route) =>
    route.fulfill({
      status: 403,
      headers: { 'access-control-allow-origin': '*' },
      json: { error: { code: 403, message: 'Refused by the test', status: 'PERMISSION_DENIED' } },
    }),
  );

  await page.getByTestId(blockingTestIds.unblockButton(mike.userId)).click();
  await page.getByTestId(testIds.common.confirmButton).click();

  await expect(page.getByTestId(testIds.common.toast)).toContainText('Couldn’t unblock Mike Torres');
  await expect(page.getByTestId(/^unblock-button-/)).toHaveCount(2);
  await expect(page.getByTestId(/^unblock-button-/).first()).toHaveAccessibleName(
    'Unblock Mike Torres',
  );
  expect(await doesDocumentExist(request, getBlockPath(me, mike))).toBe(true);
});

test('a list that could not be loaded can be tried again', async ({ page }) => {
  await page.goto('/settings');
  await expect(page.getByTestId(settingsTestIds.blockedPeopleRow)).toBeVisible();
  await page.route(FIRESTORE_LISTEN_URL, (route) => route.abort());
  await page.getByTestId(settingsTestIds.blockedPeopleRow).click();
  await expect(page.getByTestId(blockingTestIds.loadError)).toBeVisible({ timeout: 60_000 });

  await page.unroute(FIRESTORE_LISTEN_URL);
  await expect(async () => {
    await page.getByTestId(testIds.common.retryButton).click({ timeout: 1000 });
    await expect(page.getByTestId(blockingTestIds.unblockButton(mike.userId))).toBeVisible();
  }).toPass();
});
