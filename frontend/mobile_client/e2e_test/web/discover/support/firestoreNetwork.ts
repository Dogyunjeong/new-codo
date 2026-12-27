import type { Page, Request } from '@playwright/test';

// Reads and queries share one long-lived "Listen" channel; follows are
// transactions, which use plain requests under /documents.
const ANY_FIRESTORE_REQUEST = /google\.firestore\.v1\.Firestore|\/v1\/projects\/[^/]+\/databases\//;
const LISTEN_REQUEST = /google\.firestore\.v1\.Firestore\/Listen/;
const COMMIT_REQUEST = /\/documents:commit/;

/** Cuts the app off from Firestore. Call the returned function to reconnect it. */
export const blockFirestore = async (page: Page): Promise<() => Promise<void>> => {
  await page.route(ANY_FIRESTORE_REQUEST, (route) => route.abort());

  return () => page.unroute(ANY_FIRESTORE_REQUEST);
};

/** Makes the server refuse every follow and unfollow, as a security rule would. */
export const refuseFirestoreWrites = async (page: Page): Promise<void> => {
  await page.route(COMMIT_REQUEST, (route) =>
    route.fulfill({
      status: 403,
      json: { error: { code: 403, message: 'Refused by the test', status: 'PERMISSION_DENIED' } },
    }),
  );
};

const isQueryFor = (request: Request, searchedText: string): boolean =>
  decodeURIComponent(request.postData() ?? '').includes(`"stringValue":"${searchedText}"`);

interface HeldQuery {
  isSent: Promise<void>;
  release: () => void;
}

/** Keeps back the query for a text, so its answer comes only after `release`. */
export const holdQueryFor = async (page: Page, searchedText: string): Promise<HeldQuery> => {
  const sent = Promise.withResolvers<void>();
  const released = Promise.withResolvers<void>();

  await page.route(LISTEN_REQUEST, async (route) => {
    if (isQueryFor(route.request(), searchedText)) {
      sent.resolve();
      await released.promise;
    }

    await route.continue();
  });

  return { isSent: sent.promise, release: released.resolve };
};
