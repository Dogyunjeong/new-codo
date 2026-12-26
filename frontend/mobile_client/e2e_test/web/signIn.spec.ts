import { expect, test } from '@playwright/test';
import { isAuthEmulatorRunning } from './helpers/authEmulator';
import { collectConsoleErrors } from './helpers/consoleErrors';
import { signIn } from './helpers/signIn';

test('the seeded user signs in and lands on the Home tab without errors', async ({
  page,
  request,
}) => {
  test.skip(
    !(await isAuthEmulatorRunning(request)),
    'The Firebase auth emulator is not running at 127.0.0.1:9099. Start the emulators and run scripts/firestore/seed.mjs first.',
  );
  const consoleErrors = collectConsoleErrors(page);

  await signIn(page);

  expect(consoleErrors).toEqual([]);
});
