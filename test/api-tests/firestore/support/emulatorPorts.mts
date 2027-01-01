const readPort = (variableName: string, defaultPort: number): number =>
  Number(process.env[variableName] ?? defaultPort);

/** The ports of firebase.json, unless the tests run against a second set of emulators. */
export const AUTH_EMULATOR_PORT = readPort('AUTH_EMULATOR_PORT', 9099);
export const FIRESTORE_EMULATOR_PORT = readPort('FIRESTORE_EMULATOR_PORT', 8085);
export const STORAGE_EMULATOR_PORT = readPort('STORAGE_EMULATOR_PORT', 9199);
