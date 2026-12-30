import { AUTH_EMULATOR_URL, PROJECT_ID } from './emulatorAddresses';
import { requestAsAdmin } from './emulatorRequests';

const ACCOUNTS_URL = `${AUTH_EMULATOR_URL}/identitytoolkit.googleapis.com/v1/projects/${PROJECT_ID}/accounts`;

interface Account {
  localId: string;
  email: string;
  displayName?: string;
}

/** Creates only the login, without a profile, and returns its user id. */
export const createAccount = async (account: {
  displayName: string;
  email: string;
  password: string;
}): Promise<string> => {
  const response = await requestAsAdmin(ACCOUNTS_URL, 'POST', account);
  const { localId } = (await response.json()) as { localId: string };

  return localId;
};

export const findAccountsByEmail = async (email: string): Promise<Account[]> => {
  const response = await requestAsAdmin(`${ACCOUNTS_URL}:lookup`, 'POST', { email: [email] });
  const { users = [] } = (await response.json()) as { users?: Account[] };

  return users;
};

export const deleteAccount = async (userId: string): Promise<void> => {
  await requestAsAdmin(`${ACCOUNTS_URL}:delete`, 'POST', { localId: userId });
};
