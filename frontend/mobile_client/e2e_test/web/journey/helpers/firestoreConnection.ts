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

/** The request that ends a transaction, such as a like. */
export const FIRESTORE_COMMITS = '**/documents:commit';

export const slowDownFirestoreCommits = async (page: Page): Promise<void> => {
  await page.route(FIRESTORE_COMMITS, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await route.continue();
  });
};

/** The channel on which the web SDK sends writes. Reads have one of their own. */
const FIRESTORE_WRITES = '**/google.firestore.v1.Firestore/Write/**';

/**
 * From now on no write leaves the page, as on a connection that hangs, until the
 * returned function lets them go. Reads still work: without them a save would fail
 * at once instead of waiting, because it can't read the document first.
 */
export const holdFirestoreWrites = async (page: Page): Promise<() => void> => {
  let releaseWrites = () => {};
  const writesReleased = new Promise<void>((resolve) => {
    releaseWrites = resolve;
  });

  await page.route(FIRESTORE_WRITES, async (route) => {
    await writesReleased;
    await route.continue();
  });
  return releaseWrites;
};
