import { expect, test as base } from '@playwright/test';
import { collectConsoleErrors } from '../../support/consoleErrors';
import { areEmulatorsRunning } from '../../support/emulatorRequests';
import type { TestStep } from '../../support/testDocuments';
import type { TestPerson } from '../../support/testPeople';
import { FeedData } from './feedData';

interface FeedOptions {
  /** For tests that make a request fail: the browser logs those as errors. */
  isConsoleErrorExpected: boolean;
}

interface FeedFixtures {
  feedData: FeedData;
  /** A person who follows `author`, so their Following feed holds only this test's steps. */
  follower: TestPerson;
  author: TestPerson;
  /** The one step of `author`. */
  authorStep: TestStep;
  consoleErrorCheck: void;
}

export const test = base.extend<FeedFixtures & FeedOptions>({
  isConsoleErrorExpected: [false, { option: true }],

  // Playwright reads the fixtures it needs from this pattern, so it must be there even when empty.
  // eslint-disable-next-line no-empty-pattern
  feedData: async ({}, provide, testInfo) => {
    testInfo.skip(
      !(await areEmulatorsRunning()),
      'The Firebase emulators are not running. Start them for project demo-ziririt first.',
    );
    const feedData = new FeedData();

    await provide(feedData);
    await feedData.removeAll();
  },

  author: async ({ feedData }, provide) => {
    await provide(await feedData.createPerson('Avery Author'));
  },

  follower: async ({ feedData, author }, provide) => {
    const follower = await feedData.createPerson('Finley Follower');
    await feedData.follow(follower, author);
    await provide(follower);
  },

  authorStep: async ({ feedData, author }, provide) => {
    const [step] = await feedData.createSteps(await feedData.createJourney(author));
    await provide(step);
  },

  consoleErrorCheck: [
    async ({ page, isConsoleErrorExpected }, provide) => {
      const consoleErrors = collectConsoleErrors(page);

      await provide();

      if (isConsoleErrorExpected) {
        return;
      }

      expect(consoleErrors).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
