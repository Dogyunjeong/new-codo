import type { Page, Request } from '@playwright/test';
import {
  cutFirestoreOff,
  FIRESTORE_COMMITS,
  FIRESTORE_LISTEN_REQUESTS,
} from '../../support/firestoreConnection';

interface StructuredQuery {
  from: { collectionId: string }[];
  where?: unknown;
  orderBy?: { field: { fieldPath: string } }[];
}

interface ListenMessage {
  addTarget?: {
    query?: { structuredQuery: StructuredQuery };
  };
}

const isListenMessageField = (field: string): boolean => /^req\d+___data__$/.test(field);

const getQueriedCollection = (message: ListenMessage): string | undefined =>
  message.addTarget?.query?.structuredQuery.from[0].collectionId;

const readListenMessages = (request: Request): ListenMessage[] => {
  if (request.method() !== 'POST') {
    return [];
  }

  return [...new URLSearchParams(request.postData() ?? '')]
    .filter(([field]) => isListenMessageField(field))
    .map(([, message]) => JSON.parse(message) as ListenMessage);
};

/** The returned list grows with every query on the collection that the app sends. */
export const collectQueries = (page: Page, collectionId: string): StructuredQuery[] => {
  const queries: StructuredQuery[] = [];

  page.on('request', (request) => {
    if (!FIRESTORE_LISTEN_REQUESTS.test(request.url())) {
      return;
    }

    readListenMessages(request)
      .flatMap(({ addTarget }) => addTarget?.query?.structuredQuery ?? [])
      .filter(({ from }) => from[0].collectionId === collectionId)
      .forEach((query) => queries.push(query));
  });

  return queries;
};

/**
 * Whether the query asks for a page of a feed. The stories on a page need more queries on
 * posts, for the earlier steps of their journeys.
 */
export const isFeedPageQuery = ({ where, orderBy = [] }: StructuredQuery): boolean =>
  orderBy[0]?.field.fieldPath === 'createdAt' && !JSON.stringify(where).includes('inspired');

/** The returned function tells how often the app asked to save in the collection so far. */
export const countSaves = (page: Page, collectionId: string): (() => number) => {
  let savesCount = 0;

  page.on('request', (request) => {
    const isSave = FIRESTORE_COMMITS.test(request.url()) && request.method() === 'POST';

    if (isSave && request.postData()?.includes(`/documents/${collectionId}/`)) {
      savesCount += 1;
    }
  });

  return () => savesCount;
};

/**
 * Points queries on the collection at one that no security rule allows, so the
 * server really refuses them. The returned function lets them through again.
 */
export const refuseQueries = async (
  page: Page,
  collectionId: string,
): Promise<() => Promise<void>> => {
  await page.route(FIRESTORE_LISTEN_REQUESTS, async (route) => {
    const request = route.request();
    const isQueryInside = readListenMessages(request).some(
      (message) => getQueriedCollection(message) === collectionId,
    );

    if (!isQueryInside) {
      return route.continue();
    }

    const body = new URLSearchParams(request.postData() ?? '');
    [...body].forEach(([field, value]) => {
      if (!isListenMessageField(field)) {
        return;
      }

      const message = JSON.parse(value) as ListenMessage;

      if (getQueriedCollection(message) !== collectionId) {
        return;
      }

      message.addTarget!.query!.structuredQuery.from[0].collectionId = 'e2eRefused';
      body.set(field, JSON.stringify(message));
    });

    return route.continue({ postData: body.toString() });
  });

  return () => page.unroute(FIRESTORE_LISTEN_REQUESTS);
};

/** The connection is there until something is saved in the collection. The app hears of the save. */
export const cutConnectionAfterSave = async (page: Page, collectionId: string): Promise<void> => {
  await page.route(FIRESTORE_COMMITS, async (route) => {
    const isSave = route.request().postData()?.includes(`/documents/${collectionId}/`);

    if (!isSave) {
      return route.continue();
    }

    const response = await route.fetch();
    await cutFirestoreOff(page);
    return route.fulfill({ response });
  });
};
