import type { Page } from '@playwright/test';

declare global {
  interface Window {
    hasWatchedElementAppeared?: boolean;
  }
}

/**
 * Notices an element that shows even for a moment, which a normal check after
 * loading would miss. Applies to every page load after this call.
 */
export const watchForElement = async (page: Page, testId: string): Promise<void> => {
  await page.addInitScript((watchedTestId) => {
    window.hasWatchedElementAppeared = false;

    new MutationObserver(() => {
      if (document.querySelector(`[data-testid="${watchedTestId}"]`)) {
        window.hasWatchedElementAppeared = true;
      }
    }).observe(document, { childList: true, subtree: true });
  }, testId);
};

export const hasWatchedElementAppeared = (page: Page): Promise<boolean | undefined> =>
  page.evaluate(() => window.hasWatchedElementAppeared);
