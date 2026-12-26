import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const APP_FOLDER = path.resolve(__dirname, '../..');
const WEB_APP_URL = 'http://localhost:8090';
const isRunningInCi = Boolean(process.env.CI);

// Playwright empties its output folder when a run starts, so runs at the same
// time each need their own. Worker processes load this file again and inherit
// the id through the environment.
process.env.E2E_WEB_RUN_ID ??= String(process.pid);

// Under node_modules, so git ignores it.
const OUTPUT_FOLDER = path.join(
  APP_FOLDER,
  'node_modules/.cache/playwright-web',
  process.env.E2E_WEB_RUN_ID,
);

const SECOND = 1000;
const MINUTE = 60 * SECOND;

export default defineConfig({
  testDir: __dirname,
  outputDir: path.join(OUTPUT_FOLDER, 'results'),
  reporter: [
    ['list'],
    ['html', { outputFolder: path.join(OUTPUT_FOLDER, 'report'), open: 'never' }],
  ],
  fullyParallel: true,
  forbidOnly: isRunningInCi,
  // Metro builds the bundle when the first page asks for it, so the first test
  // waits for that build.
  timeout: 2 * MINUTE,
  expect: { timeout: 15 * SECOND },
  use: {
    baseURL: WEB_APP_URL,
    navigationTimeout: 90 * SECOND,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 } },
    },
  ],
  webServer: {
    command: 'yarn web:emulator',
    cwd: APP_FOLDER,
    // Metro's own status page answers even when the app does not compile. Waiting
    // for the app instead would hide a compile error behind a startup timeout.
    url: `${WEB_APP_URL}/status`,
    // Keeps Expo from opening a tab in the developer's own browser.
    env: { BROWSER: 'none' },
    // The run that starts the server also stops it. For several runs at the same
    // time, start `yarn web:emulator` yourself first and they all use that one.
    reuseExistingServer: !isRunningInCi,
    timeout: 5 * MINUTE,
  },
});
