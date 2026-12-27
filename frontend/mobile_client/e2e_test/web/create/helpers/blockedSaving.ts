import type { Page } from '@playwright/test';

/** Firestore sends every write of a transaction to an address that ends like this. */
const isFirestoreCommit = (url: URL): boolean => url.pathname.endsWith('/documents:commit');

/** Cuts the connection for saving only, so the screens around the modal still load. */
export const blockSaving = async (page: Page): Promise<void> => {
  await page.route(isFirestoreCommit, (route) => route.abort('connectionfailed'));
};

export const allowSaving = (page: Page): Promise<void> => page.unroute(isFirestoreCommit);

/** What the browser and the app log about a blocked save. */
export const BLOCKED_SAVING_ERRORS = [
  /net::ERR_CONNECTION_FAILED/,
  /\[NewStep\] Failed to share the step: FirebaseError: Connection failed/,
];
