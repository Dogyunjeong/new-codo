import type { Page } from '@playwright/test';

/**
 * Collects what the page reports as an error: `console.error` calls, failed
 * requests that the browser logs, and uncaught exceptions. Call it before the
 * first `page.goto`; the returned list keeps filling while the page is open.
 */
export const collectConsoleErrors = (page: Page): string[] => {
  const errors: string[] = [];

  page.on('console', (message) => {
    if (message.type() !== 'error') {
      return;
    }

    errors.push(`console error: ${message.text()} (${message.location().url})`);
  });

  page.on('pageerror', (error) => {
    errors.push(`page error: ${error.stack ?? error.message}`);
  });

  return errors;
};
