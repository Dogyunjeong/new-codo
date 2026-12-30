import { requestAsAdmin } from '../../support/emulatorRequests';
import type { DocumentData, StoredValue } from '../../support/firestoreValues';
import { seededPeople } from '../../support/seededPeople';
import {
  deleteDocuments,
  readDocument,
  updateDocument,
  writeDocuments,
} from '../../support/storedDocuments';

// The Edit Profile tests change the data of only this seeded person.

const MARCUS_ID = seededPeople.marcus.userId;
const MARCUS_PATH = `users/${MARCUS_ID}`;

/** Free in the seeded data. Only the tests use it, and `restoreMarcus` frees it again. */
export const FREE_USERNAME = 'marcus_codes_e2e';

const SEEDED_USERNAME = 'marcusbell';

/** As in scripts/firestore/seed/data/people.mjs. */
const SEEDED_FIELDS = {
  username: SEEDED_USERNAME,
  displayName: 'Marcus Bell',
  displayNameLower: 'marcus bell',
  bio: 'Eleven years in retail, now writing code. Late starters welcome.',
  interests: ['career', 'learning'],
};

const SEEDED_PHOTO_NAME = 'demoseed-avatar.png';

export const readMarcus = async (): Promise<DocumentData> => {
  const marcus = await readDocument(MARCUS_PATH);

  if (!marcus) {
    throw new Error('Marcus is not in the emulators. Run scripts/firestore/seed.mjs first.');
  }

  return marcus;
};

/** As for someone who signed up without a name. `restoreMarcus` puts the name back. */
export const removeMarcusName = (): Promise<void> =>
  updateDocument(MARCUS_PATH, { displayName: undefined, displayNameLower: SEEDED_USERNAME });

export const readMarcusPhotoUrl = async (): Promise<string> =>
  String((await readMarcus()).avatarUrl ?? '');

/** Who holds a username, or null when it is free. */
export const readUsernameOwnerId = async (username: string): Promise<StoredValue> =>
  (await readDocument(`usernames/${username}`))?.userId ?? null;

export const reserveUsername = (
  username: string,
  userId: string,
  createdAt: StoredValue = new Date(),
): Promise<void> =>
  writeDocuments([{ path: `usernames/${username}`, data: { userId, createdAt } }]);

/** Only the seeded username belongs to Marcus afterwards. */
const restoreReservations = async (originalMarcus: DocumentData): Promise<void> => {
  await deleteDocuments([`usernames/${FREE_USERNAME}`]);

  if ((await readUsernameOwnerId(SEEDED_USERNAME)) !== MARCUS_ID) {
    // The seed gives a person and their reservation the same date.
    await reserveUsername(SEEDED_USERNAME, MARCUS_ID, originalMarcus.createdAt);
  }
};

const deleteUploadedPhoto = async (photoUrl: string): Promise<void> => {
  if (!photoUrl || photoUrl.includes(SEEDED_PHOTO_NAME)) {
    return;
  }

  await requestAsAdmin(photoUrl.split('?')[0], 'DELETE');
};

/** Puts back the seeded username, texts and tags, and the photo and date from `originalMarcus`. */
export const restoreMarcus = async (originalMarcus: DocumentData): Promise<void> => {
  await restoreReservations(originalMarcus);

  const photoUrl = await readMarcusPhotoUrl();
  await updateDocument(MARCUS_PATH, {
    ...SEEDED_FIELDS,
    avatarUrl: originalMarcus.avatarUrl,
    updatedAt: originalMarcus.updatedAt,
  });
  await deleteUploadedPhoto(photoUrl);
};
