import firebaseConfig from '../../../../../firebase.json';

/** Exists only in the emulators, so the tests can never reach a live project. */
export const PROJECT_ID = 'demo-ziririt';

const { auth, firestore, storage } = firebaseConfig.emulators;

export const AUTH_EMULATOR_URL = `http://${auth.host}:${auth.port}`;
export const FIRESTORE_EMULATOR_URL = `http://${firestore.host}:${firestore.port}`;
export const STORAGE_EMULATOR_URL = `http://${storage.host}:${storage.port}`;
