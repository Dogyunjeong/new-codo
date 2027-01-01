/** @type {import('jest').Config} */
module.exports = {
  // The app's folder: its babel.config.js lets the tests load ids and texts from src.
  rootDir: '../../..',
  roots: ['<rootDir>/e2e_test/detox', '<rootDir>/src'],
  testMatch: ['<rootDir>/e2e_test/detox/tests/**/*.test.js'],
  testTimeout: 120000,
  maxWorkers: 1,
  globalSetup: 'detox/runners/jest/globalSetup',
  globalTeardown: 'detox/runners/jest/globalTeardown',
  reporters: ['detox/runners/jest/reporter'],
  testEnvironment: 'detox/runners/jest/testEnvironment',
  verbose: true,
};
