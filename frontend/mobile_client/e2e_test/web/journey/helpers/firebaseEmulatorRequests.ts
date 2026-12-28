import firebaseConfig from '../../../../../../firebase.json';

/** Exists only in the emulators, so these requests can never reach a live project. */
const PROJECT_ID = 'demo-ziririt';

const { auth, firestore } = firebaseConfig.emulators;

// The variables are the ones the Firebase tools use. They are only needed when
// the emulators run on other ports than firebase.json says.
const AUTH_EMULATOR_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST ?? `${auth.host}:${auth.port}`;
const FIRESTORE_EMULATOR_HOST =
  process.env.FIRESTORE_EMULATOR_HOST ?? `${firestore.host}:${firestore.port}`;

const SIGN_UP_URL = `http://${AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-api-key`;
const DOCUMENTS_NAME = `projects/${PROJECT_ID}/databases/(default)/documents`;
const DOCUMENTS_URL = `http://${FIRESTORE_EMULATOR_HOST}/v1/${DOCUMENTS_NAME}`;

/** The emulator lets this token past the security rules. */
const ADMIN_HEADERS = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };

type StoredValue = string | number | boolean | Date | null | string[] | StoredMap[] | StoredMap;

interface StoredMap {
  [field: string]: StoredValue;
}

export interface StoredDocument {
  path: string;
  data: StoredMap;
}

const sendRequest = async (url: string, options: RequestInit): Promise<Response> => {
  try {
    return await fetch(url, options);
  } catch (error) {
    throw new Error(
      `No answer from ${new URL(url).host}. Start the Firebase emulators first; plans/mobile-rebuild/data-layer.md says how.`,
      { cause: error },
    );
  }
};

const assertSucceeded = async (response: Response, action: string): Promise<void> => {
  if (response.ok) {
    return;
  }

  throw new Error(`Could not ${action}: ${response.status} ${await response.text()}`);
};

const encodeMap = (map: StoredMap): object => ({
  fields: Object.fromEntries(
    Object.entries(map).map(([field, value]) => [field, encodeValue(value)]),
  ),
});

const encodeObject = (value: Date | string[] | StoredMap[] | StoredMap): object => {
  if (value instanceof Date) {
    return { timestampValue: value.toISOString() };
  }

  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map(encodeValue) } };
  }

  return { mapValue: encodeMap(value) };
};

/** Firestore's REST API wants every value wrapped in its type. */
const encodeValue = (value: StoredValue): object => {
  if (value === null) {
    return { nullValue: null };
  }

  switch (typeof value) {
    case 'string':
      return { stringValue: value };
    case 'boolean':
      return { booleanValue: value };
    case 'number':
      return { integerValue: String(value) };
    default:
      return encodeObject(value);
  }
};

/** Creates an account that can sign in, and returns its user id. */
export const createAuthAccount = async (email: string, password: string): Promise<string> => {
  const response = await sendRequest(SIGN_UP_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  await assertSucceeded(response, `create the account ${email}`);

  const { localId } = (await response.json()) as { localId: string };
  return localId;
};

/** Writes all documents or none. Each replaces what its path held before. */
export const writeDocuments = async (documents: StoredDocument[]): Promise<void> => {
  const response = await sendRequest(`${DOCUMENTS_URL}:commit`, {
    method: 'POST',
    headers: ADMIN_HEADERS,
    body: JSON.stringify({
      writes: documents.map(({ path, data }) => ({
        update: { name: `${DOCUMENTS_NAME}/${path}`, ...encodeMap(data) },
      })),
    }),
  });
  await assertSucceeded(response, 'write the test documents');
};

export const deleteDocument = async (path: string): Promise<void> => {
  const response = await sendRequest(`${DOCUMENTS_URL}/${path}`, {
    method: 'DELETE',
    headers: ADMIN_HEADERS,
  });
  await assertSucceeded(response, `delete ${path}`);
};

export const isDocumentStored = async (path: string): Promise<boolean> => {
  const response = await sendRequest(`${DOCUMENTS_URL}/${path}`, { headers: ADMIN_HEADERS });

  if (response.status === 404) {
    return false;
  }

  await assertSucceeded(response, `read ${path}`);
  return true;
};

export interface StoredState {
  /** Changes with every write to the document */
  updateTime: string;
  isPrivate: boolean | undefined;
  /** Only journeys have one */
  category: string | undefined;
}

export const getStoredState = async (path: string): Promise<StoredState> => {
  const response = await sendRequest(`${DOCUMENTS_URL}/${path}`, { headers: ADMIN_HEADERS });
  await assertSucceeded(response, `read ${path}`);

  const { updateTime, fields } = (await response.json()) as {
    updateTime: string;
    fields: { isPrivate?: { booleanValue: boolean }; category?: { stringValue: string } };
  };
  return {
    updateTime,
    isPrivate: fields.isPrivate?.booleanValue,
    category: fields.category?.stringValue,
  };
};

/** How many documents of a top-level collection belong to the user. */
export const countDocumentsOfUser = async (
  collectionId: 'journeys' | 'posts',
  userId: string,
): Promise<number> => {
  const response = await sendRequest(`${DOCUMENTS_URL}:runQuery`, {
    method: 'POST',
    headers: ADMIN_HEADERS,
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'userId' },
            op: 'EQUAL',
            value: { stringValue: userId },
          },
        },
      },
    }),
  });
  await assertSucceeded(response, `count the ${collectionId} of ${userId}`);

  const results = (await response.json()) as { document?: object }[];
  return results.filter((result) => result.document).length;
};
