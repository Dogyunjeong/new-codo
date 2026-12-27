import { defineConfig } from 'vitest/config';

/** Unit tests of code without React. Each test mocks Firebase and the native modules it reaches. */
export default defineConfig({
  define: {
    // Metro sets it in the app.
    __DEV__: 'true',
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // Before every test, each mock forgets its calls and gets its first implementation back.
    mockReset: true,
  },
});
