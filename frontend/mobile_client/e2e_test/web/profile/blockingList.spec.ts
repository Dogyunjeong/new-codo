import { expect, test } from '@playwright/test';
import { blockingTestIds } from '../../../src/components/profile/blocking/blockingTestIds';
import { settingsTestIds } from '../../../src/components/profile/settings/settingsTestIds';
import { testIds } from '../../../src/constants/testIds';
import { collectConsoleErrors } from '../support/consoleErrors';
import { FIRESTORE_LISTEN_REQUESTS, refuseFirestoreWrites } from '../support/firestoreConnection';
import { signIn } from '../support/signIn';
import { doesDocumentExist, writeDocuments } from '../support/storedDocuments';
import { getBlockPath, toBlockDocument } from '../support/testDocuments';
import { createTestPerson, deleteTestPeople, type TestPerson } from '../support/testPeople';

const HOUR_IN_MS = 60 * 60 * 1000;

let me: TestPerson;
let mike: TestPerson;
let sam: TestPerson;

test.beforeEach(async ({ page }) => {
  me = await createTestPerson('Robin Vale');
  mike = await createTestPerson('Mike Torres');
  sam = await createTestPerson('Sam Rivera');
  // Mike was blocked last, so he comes first.
  await writeDocuments([
    toBlockDocument(me.userId, sam.userId, new Date(Date.now() - HOUR_IN_MS)),
    toBlockDocument(me.userId, mike.userId),
  ]);
  await signIn(page, me);
});

test.afterEach(async () => {
  await deleteTestPeople([me, mike, sam]);
});

test('Settings leads to the list, where I can unblock everyone', async ({ page }) => {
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
  expect(await doesDocumentExist(getBlockPath(me.userId, mike.userId))).toBe(false);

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

test('a refused unblock brings the row back in its place', async ({ page }) => {
  await page.goto('/blocked-people');
  await expect(page.getByTestId(/^unblock-button-/)).toHaveCount(2);
  await refuseFirestoreWrites(page);

  await page.getByTestId(blockingTestIds.unblockButton(mike.userId)).click();
  await page.getByTestId(testIds.common.confirmButton).click();

  await expect(page.getByTestId(testIds.common.toast)).toContainText(
    'Couldn’t unblock Mike Torres',
  );
  await expect(page.getByTestId(/^unblock-button-/)).toHaveCount(2);
  await expect(page.getByTestId(/^unblock-button-/).first()).toHaveAccessibleName(
    'Unblock Mike Torres',
  );
  expect(await doesDocumentExist(getBlockPath(me.userId, mike.userId))).toBe(true);
});

test('a list that could not be loaded can be tried again', async ({ page }) => {
  await page.goto('/settings');
  await expect(page.getByTestId(settingsTestIds.blockedPeopleRow)).toBeVisible();
  await page.route(FIRESTORE_LISTEN_REQUESTS, (route) => route.abort());
  await page.getByTestId(settingsTestIds.blockedPeopleRow).click();
  await expect(page.getByTestId(blockingTestIds.loadError)).toBeVisible({ timeout: 60_000 });

  await page.unroute(FIRESTORE_LISTEN_REQUESTS);
  await expect(async () => {
    await page.getByTestId(testIds.common.retryButton).click({ timeout: 1000 });
    await expect(page.getByTestId(blockingTestIds.unblockButton(mike.userId))).toBeVisible();
  }).toPass();
});
