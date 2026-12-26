import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

const packageSource = (packageName: string): string =>
  fileURLToPath(new URL(`../../packages/${packageName}/src`, import.meta.url));

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    environment: 'node',
    globals: true,
    testTimeout: 30000,
    hookTimeout: 10000,
    setupFiles: ['./setup.mts'],
    include: ['**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    // The Firestore tests need the Firebase emulators: see vitest.firestore.config.mts
    exclude: ['node_modules', 'dist', '.git', 'firestore/**'],
    coverage: {
      provider: 'c8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/**',
        'test/**',
        '**/*.d.ts',
        '**/*.config.*'
      ]
    }
  },
  resolve: {
    alias: {
      '@base/shared-api-controllers': packageSource('shared-api-controllers'),
      '@base/server-services': packageSource('server-services'),
      '@base/shared-types': packageSource('shared-types')
    }
  }
});
