import { expect, test } from '@playwright/test';
import { collectConsoleErrors } from './support/consoleErrors';
import { areEmulatorsRunning } from './support/emulatorRequests';
import { signIn } from './support/signIn';

test('the seeded user signs in and lands on the Home tab without errors', async ({ page }) => {
  test.skip(
    !(await areEmulatorsRunning()),
    'The Firebase emulators are not running. Start them and run scripts/firestore/seed.mjs first.',
  );
  const consoleErrors = collectConsoleErrors(page);

  await signIn(page);

  expect(consoleErrors).toEqual([]);
});
