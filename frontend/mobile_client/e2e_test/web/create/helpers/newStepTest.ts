import { expect, test as base } from '@playwright/test';
import { collectConsoleErrors } from '../../support/consoleErrors';
import { createTestPerson, deleteTestPeople, type TestPerson } from '../../support/testPeople';

/**
 * The Firestore emulator sometimes forgets a listening connection on a busy
 * computer and answers 400. The Firestore client then connects again by itself.
 */
const EMULATOR_RECONNECT_ERROR =
  /status of 400 .*:8085\/google\.firestore\.v1\.Firestore\/Listen\/channel/;

interface NewStepFixtures {
  /** The signed-in person of this test, without journeys */
  person: TestPerson;
  /** Somebody else, whose steps can inspire */
  otherPerson: TestPerson;
  /** Errors a test causes on purpose. Any other console error fails the test. */
  expectedConsoleErrors: RegExp[];
  failOnConsoleErrors: void;
}

export const test = base.extend<NewStepFixtures>({
  // Playwright reads a fixture's needs from this pattern, so it has to stay empty.
  // eslint-disable-next-line no-empty-pattern
  person: async ({}, provide) => {
    const person = await createTestPerson('Robin Vale');
    await provide(person);
    await deleteTestPeople([person]);
  },

  // eslint-disable-next-line no-empty-pattern
  otherPerson: async ({}, provide) => {
    const otherPerson = await createTestPerson('Robin Vale');
    await provide(otherPerson);
    await deleteTestPeople([otherPerson]);
  },

  // eslint-disable-next-line no-empty-pattern
  expectedConsoleErrors: async ({}, provide) => {
    await provide([EMULATOR_RECONNECT_ERROR]);
  },

  failOnConsoleErrors: [
    async ({ page, expectedConsoleErrors }, provide) => {
      const consoleErrors = collectConsoleErrors(page);
      await provide();
      const unexpectedErrors = consoleErrors.filter(
        (error) => !expectedConsoleErrors.some((expectedError) => expectedError.test(error)),
      );
      expect(unexpectedErrors, 'unexpected console errors').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
