import { expect, type APIRequestContext } from '@playwright/test';
import type { SignInCredentials } from '../helpers/signIn';

/** The only seeded person whose data the Edit Profile tests change. */
export const MARCUS_CREDENTIALS: SignInCredentials = {
  email: 'marcus@example.com',
  password: 'password123',
};

const MARCUS_DOCUMENT_URL =
  'http://127.0.0.1:8685/v1/projects/demo-ziririt/databases/(default)/documents/users/demoseed-marcus';

/** The emulators skip the security rules for this token. */
const EMULATOR_OWNER_HEADERS = { Authorization: 'Bearer owner' };

const EDITED_FIELDS = ['displayName', 'displayNameLower', 'bio', 'interests', 'avatarUrl', 'updatedAt'];

/** As in scripts/firestore/seed/data/people.mjs. */
const SEEDED_FIELDS = {
  displayName: { stringValue: 'Marcus Bell' },
  displayNameLower: { stringValue: 'marcus bell' },
  bio: { stringValue: 'Eleven years in retail, now writing code. Late starters welcome.' },
  interests: { arrayValue: { values: [{ stringValue: 'career' }, { stringValue: 'learning' }] } },
};

const SEEDED_PHOTO_NAME = 'demoseed-avatar.png';

type StoredFields = Record<string, { stringValue?: string }>;

export const readMarcus = async (request: APIRequestContext): Promise<StoredFields> => {
  const response = await request.get(MARCUS_DOCUMENT_URL, { headers: EMULATOR_OWNER_HEADERS });
  expect(response.ok()).toBe(true);
  const { fields } = await response.json();

  return fields;
};

export const readMarcusPhotoUrl = async (request: APIRequestContext): Promise<string> =>
  (await readMarcus(request)).avatarUrl.stringValue ?? '';

/** Puts back the seeded texts and tags, and the photo and date from `originalFields`. */
export const restoreMarcus = async (
  request: APIRequestContext,
  originalFields: StoredFields,
): Promise<void> => {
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
