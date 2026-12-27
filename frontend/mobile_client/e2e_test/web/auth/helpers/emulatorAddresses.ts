/** The only project these tests use. The "demo-" prefix keeps it offline. */
export const EMULATOR_PROJECT_ID = 'demo-ziririt';

// The defaults match firebase.json. Set the variables when the emulators run on
// other ports, for example next to another session on the same computer.
export const AUTH_EMULATOR_URL = process.env.E2E_AUTH_EMULATOR_URL ?? 'http://127.0.0.1:9099';
export const FIRESTORE_EMULATOR_URL =
  process.env.E2E_FIRESTORE_EMULATOR_URL ?? 'http://127.0.0.1:8085';

/** Gives a request full access to the emulators, past the security rules. */
export const EMULATOR_ADMIN_HEADERS = { Authorization: 'Bearer owner' };
