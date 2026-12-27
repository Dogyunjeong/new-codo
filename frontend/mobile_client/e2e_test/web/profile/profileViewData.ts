import { expect, type APIRequestContext, type Page } from '@playwright/test';
import { testIds } from '../../../src/constants/testIds';

const DOCUMENTS_PATH = 'projects/demo-ziririt/databases/(default)/documents';
const DOCUMENTS_URL = `http://127.0.0.1:8685/v1/${DOCUMENTS_PATH}`;

/** The emulator lets this token past the security rules. */
const ADMIN_HEADERS = { Authorization: 'Bearer owner' };

type FirestoreFields = Record<string, Record<string, unknown>>;

export const SOFIA = {
  credentials: { email: 'sofia@example.com', password: 'password123' },
  userId: 'demoseed-sofia',
  journeyId: 'demoseed-running-after-surgery',
};

export const readDocument = async (
  request: APIRequestContext,
  documentPath: string,
): Promise<FirestoreFields | null> => {
  const response = await request.get(`${DOCUMENTS_URL}/${documentPath}`, {
    headers: ADMIN_HEADERS,
  });

  if (response.status() === 404) {
    return null;
  }

  expect(response.ok()).toBe(true);
  return (await response.json()).fields;
};

export const readCount = async (
  request: APIRequestContext,
  documentPath: string,
  countField: string,
): Promise<number> => {
  const fields = await readDocument(request, documentPath);
  return Number(fields?.[countField]?.integerValue ?? 0);
};

const incrementStepsCount = (documentPath: string) => ({
  transform: {
    document: `${DOCUMENTS_PATH}/${documentPath}`,
    fieldTransforms: [{ fieldPath: 'stepsCount', increment: { integerValue: '1' } }],
  },
});

/** A new step of Sofia's, written the way the app writes one: the counts go up with it. */
export const createStepOfSofia = async (
  request: APIRequestContext,
  { stepId, content }: { stepId: string; content: string },
): Promise<void> => {
  const now = new Date().toISOString();
  const response = await request.post(`${DOCUMENTS_URL}:commit`, {
    headers: ADMIN_HEADERS,
    data: {
      writes: [
        {
          update: {
            name: `${DOCUMENTS_PATH}/posts/${stepId}`,
            fields: {
              id: { stringValue: stepId },
              userId: { stringValue: SOFIA.userId },
              journeyId: { stringValue: SOFIA.journeyId },
              journeyTitle: { stringValue: 'Running again after knee surgery' },
              journeyCategory: { stringValue: 'health' },
              isPrivate: { booleanValue: false },
              content: { stringValue: content },
              mediaFiles: { arrayValue: {} },
              hashtags: { arrayValue: {} },
              isMilestone: { booleanValue: false },
              moment: { nullValue: null },
              likesCount: { integerValue: '0' },
              commentsCount: { integerValue: '0' },
              createdAt: { timestampValue: now },
              updatedAt: { timestampValue: now },
            },
          },
        },
        incrementStepsCount(`users/${SOFIA.userId}`),
        incrementStepsCount(`journeys/${SOFIA.journeyId}`),
      ],
    },
  });

  expect(response.ok()).toBe(true);
};

const AUTH_URL = 'http://127.0.0.1:9699/identitytoolkit.googleapis.com/v1';

export interface NewPerson {
  userId: string;
  credentials: { email: string; password: string };
}

/** Someone who just signed up. The app adds their profile when they first sign in. */
export const createNewPerson = async (request: APIRequestContext): Promise<NewPerson> => {
  const credentials = {
    email: `profile-view-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`,
    password: 'password123',
  };
  const response = await request.post(`${AUTH_URL}/accounts:signUp?key=emulator`, {
    data: { ...credentials, returnSecureToken: true },
  });

  expect(response.ok()).toBe(true);
  return { userId: (await response.json()).localId, credentials };
};

export const deleteNewPerson = async (
  request: APIRequestContext,
  { userId }: NewPerson,
): Promise<void> => {
  const profile = await readDocument(request, `users/${userId}`);
  const username = profile?.username?.stringValue;
  const deletions = await Promise.all([
    request.delete(`${DOCUMENTS_URL}/users/${userId}/private/account`, { headers: ADMIN_HEADERS }),
    request.delete(`${DOCUMENTS_URL}/users/${userId}`, { headers: ADMIN_HEADERS }),
    // The app reserved it at the first sign-in. Without a profile there is none to delete.
    ...(username
      ? [request.delete(`${DOCUMENTS_URL}/usernames/${username}`, { headers: ADMIN_HEADERS })]
      : []),
    request.post(`${AUTH_URL}/projects/demo-ziririt/accounts:delete`, {
      headers: ADMIN_HEADERS,
      data: { localId: userId },
    }),
  ]);

  deletions.forEach((deletion) => expect(deletion.ok()).toBe(true));
};

export const openOwnProfile = async (page: Page): Promise<void> => {
  await page.getByTestId(testIds.navigation.profileTab).click();
  await expect(page.getByTestId(testIds.profile.header)).toBeVisible();
};
