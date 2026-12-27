import { expect, type APIRequestContext } from '@playwright/test';
import { AUTH_EMULATOR_URL, EMULATOR_PROJECT_ID } from './emulatorAddresses';

interface EmailCode {
  email: string;
  requestType: string;
}

/** How many password reset emails the auth emulator would have sent to this address. */
export const countPasswordResetEmails = async (
  request: APIRequestContext,
  email: string,
): Promise<number> => {
  const response = await request.get(
    `${AUTH_EMULATOR_URL}/emulator/v1/projects/${EMULATOR_PROJECT_ID}/oobCodes`,
  );

  await expect(response).toBeOK();
  const { oobCodes }: { oobCodes: EmailCode[] } = await response.json();
  return oobCodes.filter(
    (code) => code.requestType === 'PASSWORD_RESET' && code.email === email,
  ).length;
};
