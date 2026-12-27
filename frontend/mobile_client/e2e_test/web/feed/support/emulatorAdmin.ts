/**
 * Admin access to the Firebase emulators, which security rules do not limit.
 * The addresses follow the usual Firebase variables, so a run can use emulators
 * on other ports; the project id is fixed, so it can never reach a live project.
 */
const PROJECT_ID = 'demo-ziririt';
const AUTH_EMULATOR_URL = `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST ?? '127.0.0.1:9099'}`;
const FIRESTORE_EMULATOR_URL = `http://${process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8085'}`;

const ACCOUNTS_URL = `${AUTH_EMULATOR_URL}/identitytoolkit.googleapis.com/v1`;
const DATABASE_NAME = `projects/${PROJECT_ID}/databases/(default)/documents`;
const DOCUMENTS_URL = `${FIRESTORE_EMULATOR_URL}/v1/${DATABASE_NAME}`;

export type StoredValue =
  | string
  | number
  | boolean
  | null
  | Date
  | StoredValue[]
  | { [field: string]: StoredValue };

export type StoredDocument = Record<string, StoredValue>;

export interface DocumentToWrite {
  path: string;
  data: StoredDocument;
}

const isReachable = async (url: string): Promise<boolean> => {
  try {
    await fetch(url, { signal: AbortSignal.timeout(3000) });
    return true;
  } catch {
    return false;
  }
};

export const areEmulatorsRunning = async (): Promise<boolean> => {
  const answers = await Promise.all([AUTH_EMULATOR_URL, FIRESTORE_EMULATOR_URL].map(isReachable));
  return answers.every(Boolean);
};

const CONFLICT_STATUS = 409;
const MAX_CONFLICT_RETRIES = 3;

const sendAsAdmin = async (
  url: string,
  method: string,
  body?: unknown,
  retriesLeft = MAX_CONFLICT_RETRIES,
): Promise<Response> => {
  const response = await fetch(url, {
    method,
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  // Firestore asks to try again when the app's own transaction holds the document.
  if (response.status === CONFLICT_STATUS && retriesLeft > 0) {
    return sendAsAdmin(url, method, body, retriesLeft - 1);
  }

  if (!response.ok && response.status !== 404) {
    throw new Error(`${method} ${url} gave ${response.status}: ${await response.text()}`);
  }

  return response;
};

// ----- Firestore's JSON form of a value -----

const toFirestoreFields = (data: StoredDocument) =>
  Object.fromEntries(
    Object.entries(data).map(([field, value]) => [field, toFirestoreValue(value)]),
  );

const toFirestoreValue = (value: StoredValue): Record<string, unknown> => {
  if (value === null) {
    return { nullValue: null };
  }

  if (value instanceof Date) {
    return { timestampValue: value.toISOString() };
  }

  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map(toFirestoreValue) } };
  }

  if (typeof value === 'object') {
    return { mapValue: { fields: toFirestoreFields(value) } };
  }

  if (typeof value === 'number') {
    return { integerValue: String(value) };
  }

  if (typeof value === 'boolean') {
    return { booleanValue: value };
  }

  return { stringValue: value };
};

// ----- Documents -----

export const writeDocuments = async (documents: DocumentToWrite[]): Promise<void> => {
  await sendAsAdmin(`${DOCUMENTS_URL}:commit`, 'POST', {
    writes: documents.map(({ path, data }) => ({
      update: { name: `${DATABASE_NAME}/${path}`, fields: toFirestoreFields(data) },
    })),
  });
};

export const doesDocumentExist = async (path: string): Promise<boolean> => {
  const response = await sendAsAdmin(`${DOCUMENTS_URL}/${path}`, 'GET');
  return response.ok;
};

/** Undefined when the document or the field does not exist. */
export const readTextField = async (path: string, field: string): Promise<string | undefined> => {
  const response = await sendAsAdmin(`${DOCUMENTS_URL}/${path}`, 'GET');
  const { fields } = (await response.json()) as {
    fields?: Record<string, { stringValue?: string }>;
  };
  return fields?.[field]?.stringValue;
};

const listDocumentPaths = async (collectionPath: string): Promise<string[]> => {
  const response = await sendAsAdmin(`${DOCUMENTS_URL}/${collectionPath}?pageSize=300`, 'GET');
  const { documents = [] } = (await response.json()) as { documents?: { name: string }[] };
  return documents.map(({ name }) => name.slice(DATABASE_NAME.length + 1));
};

/** Also finds the steps that the person shared in the app. */
export const listStepPathsOfUser = async (userId: string): Promise<string[]> => {
  const response = await sendAsAdmin(`${DOCUMENTS_URL}:runQuery`, 'POST', {
    structuredQuery: {
      from: [{ collectionId: 'posts' }],
      where: {
        fieldFilter: {
          field: { fieldPath: 'userId' },
          op: 'EQUAL',
          value: { stringValue: userId },
        },
      },
    },
  });
  const results = (await response.json()) as { document?: { name: string } }[];
  return results.flatMap(({ document }) =>
    document ? [document.name.slice(DATABASE_NAME.length + 1)] : [],
  );
};

export const deleteDocuments = async (paths: string[]): Promise<void> => {
  await sendAsAdmin(`${DOCUMENTS_URL}:commit`, 'POST', {
    writes: paths.map((path) => ({ delete: `${DATABASE_NAME}/${path}` })),
  });
};

export const deleteCollections = async (collectionPaths: string[]): Promise<void> => {
  const documentPaths = await Promise.all(collectionPaths.map(listDocumentPaths));
  await deleteDocuments(documentPaths.flat());
};

// ----- Sign-ins -----

export const createSignIn = async (email: string, password: string): Promise<string> => {
  const response = await sendAsAdmin(`${ACCOUNTS_URL}/accounts:signUp?key=demo-api-key`, 'POST', {
    email,
    password,
  });
  const { localId } = (await response.json()) as { localId: string };
  return localId;
};

export const deleteSignIn = async (userId: string): Promise<void> => {
  await sendAsAdmin(`${ACCOUNTS_URL}/projects/${PROJECT_ID}/accounts:delete`, 'POST', {
    localId: userId,
  });
};
