import { expect, type APIRequestContext } from '@playwright/test';
import {
  EMULATOR_ADMIN_HEADERS,
  EMULATOR_PROJECT_ID,
  FIRESTORE_EMULATOR_URL,
} from './emulatorAddresses';
import type { TestPerson } from './testPerson';

/** Values as the Firestore REST API writes them, such as `{ stringValue: 'Robin' }`. */
type FirestoreFields = Record<string, Record<string, unknown>>;

export interface ProfileDocument {
  /** The path of the document, ending in `users/{uid}`. */
  name: string;
  fields: FirestoreFields;
}

const DOCUMENTS_PATH = `projects/${EMULATOR_PROJECT_ID}/databases/(default)/documents`;
const DOCUMENTS_URL = `${FIRESTORE_EMULATOR_URL}/v1/${DOCUMENTS_PATH}`;

export const readUsername = ({ fields }: ProfileDocument): unknown => fields.username?.stringValue;

/** Every public profile with this display name; a second one would be a bug. */
export const findProfilesByDisplayName = async (
  request: APIRequestContext,
  displayName: string,
): Promise<ProfileDocument[]> => {
  const response = await request.post(`${DOCUMENTS_URL}:runQuery`, {
    headers: EMULATOR_ADMIN_HEADERS,
    data: {
      structuredQuery: {
        from: [{ collectionId: 'users' }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'displayName' },
            op: 'EQUAL',
            value: { stringValue: displayName },
          },
        },
      },
    },
  });

  await expect(response).toBeOK();
  const results: { document?: ProfileDocument }[] = await response.json();
  return results.flatMap(({ document }) => (document ? [document] : []));
};

const writeDocument = async (
  request: APIRequestContext,
  path: string,
  fields: FirestoreFields,
): Promise<void> => {
  const response = await request.patch(`${DOCUMENTS_URL}/${path}`, {
    headers: EMULATOR_ADMIN_HEADERS,
    data: { fields },
  });

  await expect(response).toBeOK();
};

/** Writes the documents that a finished sign-up leaves behind. */
export const createProfile = async (
  request: APIRequestContext,
  uid: string,
  { displayName, email, username }: TestPerson,
): Promise<void> => {
  const now = { timestampValue: new Date().toISOString() };
  const noneYet = { integerValue: '0' };

  await writeDocument(request, `users/${uid}`, {
    id: { stringValue: uid },
    username: { stringValue: username },
    isUsernameChosen: { booleanValue: true },
    displayName: { stringValue: displayName },
    displayNameLower: { stringValue: displayName.toLowerCase() },
    interests: { arrayValue: {} },
    isPrivate: { booleanValue: false },
    followersCount: noneYet,
    followingCount: noneYet,
    journeysCount: noneYet,
    stepsCount: noneYet,
    createdAt: now,
    updatedAt: now,
  });
  await writeDocument(request, `usernames/${username}`, {
    userId: { stringValue: uid },
    createdAt: now,
  });
  await writeDocument(request, `users/${uid}/private/account`, {
    email: { stringValue: email },
    updatedAt: now,
  });
};
