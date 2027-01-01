import type { Page } from '@playwright/test';
import { FIRESTORE_EMULATOR_URL } from './emulatorAddresses';

/** Every request the app sends to Firestore */
const FIRESTORE_REQUESTS = `${FIRESTORE_EMULATOR_URL}/**`;

/** Queries and reads of a screen share one long-lived "Listen" channel. */
export const FIRESTORE_LISTEN_REQUESTS = /\/google\.firestore\.v1\.Firestore\/Listen\/channel/;

/** The app saves everything in transactions. They start with this read, */
export const FIRESTORE_TRANSACTION_READS = /\/documents:batchGet/;

/** and end with this request. */
export const FIRESTORE_COMMITS = /\/documents:commit/;

/**
 * Cuts the app off from its data while the page itself still loads and the browser
 * thinks it is online, as with bad reception. Returns the function that reconnects it.
 */
export const cutFirestoreOff = async (page: Page): Promise<() => Promise<void>> => {
  await page.route(FIRESTORE_REQUESTS, (route) => route.abort('internetdisconnected'));

  return () => page.unroute(FIRESTORE_REQUESTS);
};

/** The server refuses every save, as a security rule would, until the returned function is called. */
export const refuseFirestoreWrites = async (page: Page): Promise<() => Promise<void>> => {
  await page.route(FIRESTORE_COMMITS, (route) =>
    route.fulfill({
      status: 403,
      json: { error: { code: 403, message: 'Refused by the test', status: 'PERMISSION_DENIED' } },
    }),
  );

  return () => page.unroute(FIRESTORE_COMMITS);
};

/**
 * No save leaves the page, as on a connection that hangs, until the returned function
 * lets them go. Reads still work: without them a save would fail at once instead of
 * waiting, because it can't read the document first.
 */
export const holdFirestoreWrites = async (page: Page): Promise<() => void> => {
  let releaseWrites = () => {};
  const writesReleased = new Promise<void>((resolve) => {
    releaseWrites = resolve;
  });

  await page.route(FIRESTORE_COMMITS, async (route) => {
    await writesReleased;
    await route.continue();
  });

  return releaseWrites;
};
