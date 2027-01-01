import type { Page } from '@playwright/test';

const LATE_ERROR_WINDOW_MS = 3000;

/**
 * Leaves time for requests that fail after the screen shows. The time is fixed
 * because a signed-in page never becomes idle: Firestore keeps a request open.
 */
export const waitForLateErrors = (page: Page): Promise<void> =>
  page.waitForTimeout(LATE_ERROR_WINDOW_MS);
