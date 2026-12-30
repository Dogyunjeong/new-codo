import type { Page, Request } from '@playwright/test';
import { FIRESTORE_LISTEN_REQUESTS } from '../../support/firestoreConnection';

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

  await page.route(FIRESTORE_LISTEN_REQUESTS, async (route) => {
    if (isQueryFor(route.request(), searchedText)) {
      sent.resolve();
      await released.promise;
    }

    await route.continue();
  });

  return { isSent: sent.promise, release: released.resolve };
};
