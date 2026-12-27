// A project id that starts with "demo-" exists only in the emulators. It and the
// addresses are fixed on purpose: tests must have no way to reach a live project.
const PROJECT_ID = 'demo-ziririt';
const AUTH_ADMIN_URL = `http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/${PROJECT_ID}`;
const FIRESTORE_DOCUMENTS_URL = `http://127.0.0.1:8085/v1/projects/${PROJECT_ID}/databases/(default)/documents`;
const STORAGE_OBJECTS_URL = `http://127.0.0.1:9199/storage/v1/b/${PROJECT_ID}.appspot.com/o`;

/** The emulators accept this in place of a real admin token; security rules do not limit it. */
const ADMIN_HEADERS = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };

const requestAsAdmin = async (url: string, method: string, body?: unknown): Promise<Response> => {
  const response = await fetch(url, {
    method,
    headers: ADMIN_HEADERS,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok && response.status !== 404) {
    throw new Error(`${method} ${url} answered ${response.status}: ${await response.text()}`);
  }

  return response;
};

export const authEmulator = {
  createAccount: (account: Record<string, unknown>) =>
    requestAsAdmin(`${AUTH_ADMIN_URL}/accounts`, 'POST', account),
  deleteAccount: (localId: string) =>
    requestAsAdmin(`${AUTH_ADMIN_URL}/accounts:delete`, 'POST', { localId }),
};

export const firestoreEmulator = {
  request: (path: string, method: string, body?: unknown) =>
    requestAsAdmin(`${FIRESTORE_DOCUMENTS_URL}${path}`, method, body),
};

export const storageEmulator = {
  listFileNames: async (folder: string): Promise<string[]> => {
    const response = await requestAsAdmin(
      `${STORAGE_OBJECTS_URL}?prefix=${encodeURIComponent(folder)}`,
      'GET',
    );
    const { items = [] } = (await response.json()) as { items?: { name: string }[] };
    return items.map(({ name }) => name);
  },
  deleteFile: (name: string) =>
    requestAsAdmin(`${STORAGE_OBJECTS_URL}/${encodeURIComponent(name)}`, 'DELETE'),
};
