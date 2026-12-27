import { expect, type APIRequestContext } from '@playwright/test';
import type { SignInCredentials } from '../helpers/signIn';
import { DOCUMENTS_URL } from './profileEmulators';

/** The only seeded person whose data the Edit Profile tests change. */
export const MARCUS_CREDENTIALS: SignInCredentials = {
  email: 'marcus@example.com',
  password: 'password123',
};

const MARCUS_ID = 'demoseed-marcus';
const MARCUS_DOCUMENT_URL = `${DOCUMENTS_URL}/users/${MARCUS_ID}`;

/** Free in the seeded data. Only the tests use it, and `restoreMarcus` frees it again. */
export const FREE_USERNAME = 'marcus_codes_e2e';

/** The emulators skip the security rules for this token. */
const EMULATOR_OWNER_HEADERS = { Authorization: 'Bearer owner' };

const EDITED_FIELDS = [
  'username',
  'displayName',
  'displayNameLower',
  'bio',
  'interests',
  'avatarUrl',
  'updatedAt',
];

/** As in scripts/firestore/seed/data/people.mjs. */
const SEEDED_FIELDS = {
  username: { stringValue: 'marcusbell' },
  displayName: { stringValue: 'Marcus Bell' },
  displayNameLower: { stringValue: 'marcus bell' },
  bio: { stringValue: 'Eleven years in retail, now writing code. Late starters welcome.' },
  interests: { arrayValue: { values: [{ stringValue: 'career' }, { stringValue: 'learning' }] } },
};

const SEEDED_PHOTO_NAME = 'demoseed-avatar.png';

type StoredFields = Record<string, { stringValue?: string; timestampValue?: string }>;

export const readMarcus = async (request: APIRequestContext): Promise<StoredFields> => {
  const response = await request.get(MARCUS_DOCUMENT_URL, { headers: EMULATOR_OWNER_HEADERS });
  expect(response.ok()).toBe(true);
  const { fields } = await response.json();

  return fields;
};

/** As for someone who signed up without a name. `restoreMarcus` puts the name back. */
export const removeMarcusName = async (request: APIRequestContext): Promise<void> => {
  const updateMask = 'updateMask.fieldPaths=displayName&updateMask.fieldPaths=displayNameLower';
  const response = await request.patch(`${MARCUS_DOCUMENT_URL}?${updateMask}`, {
    headers: EMULATOR_OWNER_HEADERS,
    data: { fields: { displayNameLower: SEEDED_FIELDS.username } },
  });
  expect(response.ok()).toBe(true);
};

export const readMarcusPhotoUrl = async (request: APIRequestContext): Promise<string> =>
  (await readMarcus(request)).avatarUrl.stringValue ?? '';

const toReservationUrl = (username: string) => `${DOCUMENTS_URL}/usernames/${username}`;

/** Who holds a username, or null when it is free. */
export const readUsernameOwnerId = async (
  request: APIRequestContext,
  username: string,
): Promise<string | null> => {
  const response = await request.get(toReservationUrl(username), {
    headers: EMULATOR_OWNER_HEADERS,
  });

  if (response.status() === 404) {
    return null;
  }

  expect(response.ok()).toBe(true);
  const { fields } = await response.json();

  return fields.userId.stringValue;
};

export const reserveUsername = async (
  request: APIRequestContext,
  username: string,
  userId: string,
  createdAt = new Date().toISOString(),
): Promise<void> => {
  const response = await request.patch(toReservationUrl(username), {
    headers: EMULATOR_OWNER_HEADERS,
    data: {
      fields: {
        userId: { stringValue: userId },
        createdAt: { timestampValue: createdAt },
      },
    },
  });
  expect(response.ok()).toBe(true);
};

const restoreReservations = async (
  request: APIRequestContext,
  originalFields: StoredFields,
): Promise<void> => {
  const response = await request.delete(toReservationUrl(FREE_USERNAME), {
    headers: EMULATOR_OWNER_HEADERS,
  });
  expect(response.ok()).toBe(true);

  const seededUsername = SEEDED_FIELDS.username.stringValue;

  if ((await readUsernameOwnerId(request, seededUsername)) !== MARCUS_ID) {
    // The seed gives a person and their reservation the same date.
    await reserveUsername(
      request,
      seededUsername,
      MARCUS_ID,
      originalFields.createdAt.timestampValue,
    );
  }
};

/** Puts back the seeded username, texts and tags, and the photo and date from `originalFields`. */
export const restoreMarcus = async (
  request: APIRequestContext,
  originalFields: StoredFields,
): Promise<void> => {
  await restoreReservations(request, originalFields);

  const uploadedPhotoUrl = await readMarcusPhotoUrl(request);
  const updateMask = EDITED_FIELDS.map((field) => `updateMask.fieldPaths=${field}`).join('&');
  const response = await request.patch(`${MARCUS_DOCUMENT_URL}?${updateMask}`, {
    headers: EMULATOR_OWNER_HEADERS,
    data: {
      fields: {
        ...SEEDED_FIELDS,
        avatarUrl: originalFields.avatarUrl,
        updatedAt: originalFields.updatedAt,
      },
    },
  });
  expect(response.ok()).toBe(true);

  if (uploadedPhotoUrl.includes(SEEDED_PHOTO_NAME)) {
    return;
  }

  await request.delete(uploadedPhotoUrl.split('?')[0], { headers: EMULATOR_OWNER_HEADERS });
};
