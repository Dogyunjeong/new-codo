import { AUTH_EMULATOR_URL, FIRESTORE_EMULATOR_URL } from './emulatorAddresses';

/** The emulators let this token past the security rules. */
const ADMIN_HEADERS = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };

const NOT_FOUND_STATUS = 404;
const CONFLICT_STATUS = 409;
const MAX_CONFLICT_RETRIES = 3;

const isAnswering = async (url: string): Promise<boolean> => {
  try {
    await fetch(url, { signal: AbortSignal.timeout(3000) });
    return true;
  } catch {
    return false;
  }
};

export const areEmulatorsRunning = async (): Promise<boolean> => {
  const answers = await Promise.all([AUTH_EMULATOR_URL, FIRESTORE_EMULATOR_URL].map(isAnswering));
  return answers.every(Boolean);
};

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

/** Answers with status 404 are returned, because "not there" is often what a test asks. */
export const requestAsAdmin = async (
  url: string,
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  body?: unknown,
  retriesLeft = MAX_CONFLICT_RETRIES,
): Promise<Response> => {
  const response = await sendRequest(url, {
    method,
    headers: ADMIN_HEADERS,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  // Firestore asks to try again when the app's own transaction holds the document.
  if (response.status === CONFLICT_STATUS && retriesLeft > 0) {
    return requestAsAdmin(url, method, body, retriesLeft - 1);
  }

  if (!response.ok && response.status !== NOT_FOUND_STATUS) {
    throw new Error(`${method} ${url} answered ${response.status}: ${await response.text()}`);
  }

  return response;
};
