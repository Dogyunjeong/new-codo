import type { Page, Request, Route } from '@playwright/test';

/**
 * Watches and disturbs what the app asks of Firestore. The SDK sends its queries
 * in the bodies of a long-lived "Listen" channel and its transactions as single
 * "commit" requests.
 */
const LISTEN_CHANNEL = '**/google.firestore.v1.Firestore/Listen/channel**';
const COMMIT_REQUEST = '**/documents:commit';
/** Also the reads inside a transaction */
const TRANSACTION_REQUEST = '**/documents:*';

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
    if (!request.url().includes('/Listen/channel')) {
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
 * posts: for the step before each of them, and for the steps that they inspired. The reader's
 * own journeys also ask for the steps that they inspired.
 */
export const isFeedPageQuery = ({ where, orderBy = [] }: StructuredQuery): boolean =>
  orderBy[0]?.field.fieldPath === 'createdAt' &&
  !JSON.stringify(where).includes('inspired');

/** The returned function tells how often the app asked to save in the collection so far. */
export const countSaves = (page: Page, collectionId: string): (() => number) => {
  let savesCount = 0;

  page.on('request', (request) => {
    const isSave = request.url().endsWith('/documents:commit') && request.method() === 'POST';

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
  await page.route(LISTEN_CHANNEL, async (route) => {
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

  return () => page.unroute(LISTEN_CHANNEL);
};

/** The app saves everything in transactions; the server refuses them from now on. */
export const refuseTransactions = async (page: Page): Promise<() => Promise<void>> => {
  await page.route(COMMIT_REQUEST, (route) =>
    route.fulfill({
      status: 403,
      headers: { 'Access-Control-Allow-Origin': '*' },
      json: { error: { code: 403, message: 'Refused by the test', status: 'PERMISSION_DENIED' } },
    }),
  );

  return () => page.unroute(COMMIT_REQUEST);
};

/** Transactions wait on their way to the server until the returned function is called. */
export const holdTransactions = async (page: Page): Promise<() => void> => {
  let releaseTransactions = () => {};
  const release = new Promise<void>((resolve) => {
    releaseTransactions = resolve;
  });

  await page.route(COMMIT_REQUEST, async (route) => {
    await release;
    await route.continue();
  });

  return releaseTransactions;
};

const failWithoutConnection = (route: Route): Promise<void> => route.abort('internetdisconnected');

/**
 * Every request to Firestore fails, while the browser still thinks it is online,
 * as with bad reception. The returned function brings the connection back.
 */
export const cutConnection = async (page: Page): Promise<() => Promise<void>> => {
  await page.route(LISTEN_CHANNEL, failWithoutConnection);
  await page.route(TRANSACTION_REQUEST, failWithoutConnection);

  return async () => {
    await page.unroute(LISTEN_CHANNEL, failWithoutConnection);
    await page.unroute(TRANSACTION_REQUEST, failWithoutConnection);
  };
};

/** The connection is there until something is saved in the collection. The app hears of the save. */
export const cutConnectionAfterSave = async (page: Page, collectionId: string): Promise<void> => {
  await page.route(COMMIT_REQUEST, async (route) => {
    const isSave = route.request().postData()?.includes(`/documents/${collectionId}/`);

    if (!isSave) {
      return route.continue();
    }

    const response = await route.fetch();
    await cutConnection(page);
    return route.fulfill({ response });
  });
};
