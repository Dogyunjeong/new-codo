import { EMULATOR_PROJECT_ID, FIRESTORE_EMULATOR_URL } from '../auth/helpers/emulatorAddresses';

/** Set the variable when the storage emulator runs on another port than in firebase.json. */
const STORAGE_EMULATOR_URL = process.env.E2E_STORAGE_EMULATOR_URL ?? 'http://127.0.0.1:9199';

export const DOCUMENTS_PATH = `projects/${EMULATOR_PROJECT_ID}/databases/(default)/documents`;
export const DOCUMENTS_URL = `${FIRESTORE_EMULATOR_URL}/v1/${DOCUMENTS_PATH}`;
export const PHOTOS_URL = `${STORAGE_EMULATOR_URL}/v0/b/${EMULATOR_PROJECT_ID}.appspot.com/o`;

/** Every request the app sends to that emulator. */
export const FIRESTORE_REQUESTS = new RegExp(`^${FIRESTORE_EMULATOR_URL}/`);
export const PHOTO_REQUESTS = new RegExp(`^${STORAGE_EMULATOR_URL}/v0/b/`);
