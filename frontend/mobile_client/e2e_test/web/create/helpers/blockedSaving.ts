import type { Page } from '@playwright/test';
import { FIRESTORE_COMMITS } from '../../support/firestoreConnection';

/** Cuts the connection for saving only, so the screens around the modal still load. */
export const blockSaving = async (page: Page): Promise<void> => {
  await page.route(FIRESTORE_COMMITS, (route) => route.abort('connectionfailed'));
};

export const allowSaving = (page: Page): Promise<void> => page.unroute(FIRESTORE_COMMITS);

/** What the browser and the app log about a blocked save. */
export const BLOCKED_SAVING_ERRORS = [
  /net::ERR_CONNECTION_FAILED/,
  /\[NewStep\] Failed to share the step: FirebaseError: Connection failed/,
];
