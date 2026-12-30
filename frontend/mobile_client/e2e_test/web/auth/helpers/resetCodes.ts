import { AUTH_EMULATOR_URL, PROJECT_ID } from '../../support/emulatorAddresses';
import { requestAsAdmin } from '../../support/emulatorRequests';

const EMAIL_CODES_URL = `${AUTH_EMULATOR_URL}/emulator/v1/projects/${PROJECT_ID}/oobCodes`;

interface EmailCode {
  email: string;
  requestType: string;
}

/** How many password reset emails the auth emulator would have sent to this address. */
export const countPasswordResetEmails = async (email: string): Promise<number> => {
  const response = await requestAsAdmin(EMAIL_CODES_URL, 'GET');
  const { oobCodes } = (await response.json()) as { oobCodes: EmailCode[] };

  return oobCodes.filter((code) => code.requestType === 'PASSWORD_RESET' && code.email === email)
    .length;
};
