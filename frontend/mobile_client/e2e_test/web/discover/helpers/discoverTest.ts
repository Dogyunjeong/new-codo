import { test as base } from '@playwright/test';
import { areEmulatorsRunning } from '../../support/emulatorRequests';
import { createTestPerson, deleteTestPeople, type TestPerson } from '../../support/testPeople';

interface DiscoverFixtures {
  emulators: void;
  /** Makes a person who is deleted after the test, with everything they own. */
  addTestPerson: (displayName: string) => Promise<TestPerson>;
}

/**
 * Tests that only read use the seeded people. A test that writes makes its own
 * people, so tests can run side by side and in any order.
 */
export const test = base.extend<DiscoverFixtures>({
  emulators: [
    async ({ baseURL: _baseURL }, runTest, testInfo) => {
      testInfo.skip(
        !(await areEmulatorsRunning()),
        'The Firebase emulators are not running. Start them and run scripts/firestore/seed.mjs first.',
      );
      await runTest();
    },
    { auto: true },
  ],

  addTestPerson: async ({ emulators: _emulators }, runTest) => {
    const testPeople: TestPerson[] = [];

    await runTest(async (displayName) => {
      const testPerson = await createTestPerson(displayName);
      testPeople.push(testPerson);
      return testPerson;
    });

    await deleteTestPeople(testPeople);
  },
});

export { expect } from '@playwright/test';
