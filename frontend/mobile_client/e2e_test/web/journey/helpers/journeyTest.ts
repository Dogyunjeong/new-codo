import { expect, test as baseTest } from '@playwright/test';
import { collectConsoleErrors } from '../../helpers/consoleErrors';

interface JourneyTestFixtures {
  /** For tests that cause errors on purpose, such as a lost connection */
  allowedConsoleErrors: RegExp | null;
  failOnConsoleErrors: void;
}

/** Fails a test when its page logs an error that the test does not allow. */
export const test = baseTest.extend<JourneyTestFixtures>({
  allowedConsoleErrors: [null, { option: true }],
  failOnConsoleErrors: [
    async ({ page, allowedConsoleErrors }, use) => {
      const consoleErrors = collectConsoleErrors(page);

      await use();

      const unexpectedErrors = consoleErrors.filter(
        (consoleError) => !allowedConsoleErrors?.test(consoleError),
      );
      expect(unexpectedErrors).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
