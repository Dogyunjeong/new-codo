import { defineConfig } from 'vitest/config';

// The port of firebase.json, unless the tests run against a second emulator.
const firestorePort = process.env.FIRESTORE_EMULATOR_PORT ?? '8085';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['{src,test}/**/*.test.mts'],
    env: {
      // Only the port can be changed: the host stays local, so no test reaches live data.
      FIRESTORE_EMULATOR_HOST: `127.0.0.1:${firestorePort}`,
      // Otherwise Google's libraries look for a server of Google Cloud to log in with.
      METADATA_SERVER_DETECTION: 'none',
    },
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
