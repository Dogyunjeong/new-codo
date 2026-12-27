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

export const openOwnProfile = async (page: Page): Promise<void> => {
  await page.getByTestId(testIds.navigation.profileTab).click();
  await expect(page.getByTestId(testIds.profile.header)).toBeVisible();
};
