import type { Page } from '@playwright/test';

/** Every request of the Firestore web SDK, whatever host and port it talks to. */
const FIRESTORE_REQUESTS = '**/google.firestore.v1.Firestore/**';

/** For `allowedConsoleErrors`: what the browser, Firestore and the sign-in log without a connection */
export const LOST_CONNECTION_ERRORS =
  /net::ERR_FAILED|Could not reach Cloud Firestore backend|Failed to hydrate user profile/;

/**
 * From now on the page can't reach Firestore, as without a network. Open a page
 * after it: a screen from before may have left answers in Firestore's memory.
 */
export const cutFirestoreConnection = async (page: Page): Promise<void> => {
  await page.route(FIRESTORE_REQUESTS, (route) => route.abort());
};

export const restoreFirestoreConnection = async (page: Page): Promise<void> => {
  await page.unroute(FIRESTORE_REQUESTS);
};
