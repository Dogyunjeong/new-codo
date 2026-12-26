import type { APIRequestContext } from '@playwright/test';

const AUTH_EMULATOR_URL = 'http://127.0.0.1:9099';

export const isAuthEmulatorRunning = async (request: APIRequestContext): Promise<boolean> => {
  try {
    const response = await request.get(AUTH_EMULATOR_URL);
    return response.ok();
  } catch {
    return false;
  }
};
