import { expect, type APIRequestContext } from '@playwright/test';
import { AUTH_EMULATOR_URL, EMULATOR_ADMIN_HEADERS, EMULATOR_PROJECT_ID } from './emulatorAddresses';
import type { TestPerson } from './testPerson';

export interface EmulatorAccount {
  localId: string;
  email: string;
  displayName?: string;
}

const IDENTITY_API_URL = `${AUTH_EMULATOR_URL}/identitytoolkit.googleapis.com/v1/projects/${EMULATOR_PROJECT_ID}`;

export const findAccountsByEmail = async (
  request: APIRequestContext,
  email: string,
): Promise<EmulatorAccount[]> => {
  const response = await request.post(`${IDENTITY_API_URL}/accounts:lookup`, {
    headers: EMULATOR_ADMIN_HEADERS,
    data: { email: [email] },
  });

  await expect(response).toBeOK();
  const { users = [] } = await response.json();
  return users;
};

/** Creates only the Firebase account and returns its id. */
export const createAccount = async (
  request: APIRequestContext,
  { displayName, email, password }: TestPerson,
): Promise<string> => {
  const response = await request.post(`${IDENTITY_API_URL}/accounts`, {
    headers: EMULATOR_ADMIN_HEADERS,
    data: { displayName, email, password },
  });

  await expect(response).toBeOK();
  const { localId } = await response.json();
  return localId;
};
