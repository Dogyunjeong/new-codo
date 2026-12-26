import { defineConfig } from 'vitest/config';

/**
 * Runs the Firestore controllers and security rules against the local Firebase
 * emulators. Kept apart from `yarn test`, which needs the backend services.
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['firestore/**/*.test.mts'],
    testTimeout: 45000,
    hookTimeout: 30000,
    // The Node SDK's gRPC stream to the emulator sometimes breaks ("Received
    // message larger than max") while several queries run at once, and is then
    // offline for about 10 seconds. Every try starts with new users.
    retry: 2,
  },
});
