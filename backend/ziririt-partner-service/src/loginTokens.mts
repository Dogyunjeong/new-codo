import {
  createRemoteJWKSet,
  jwtVerify,
  UnsecuredJWT,
  type JWTClaimVerificationOptions,
  type JWTPayload,
  type JWTVerifyGetKey,
} from 'jose';

const GOOGLE_KEYS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

/** What a token says. Throws an error of jose when it is not genuine or breaks a rule. */
export type ReadToken = (token: string, rules: JWTClaimVerificationOptions) => Promise<JWTPayload>;

/** For tokens that Firebase signed. `keys` finds the key that a token names. */
export const createSignedTokenReader =
  (keys: JWTVerifyGetKey = createRemoteJWKSet(new URL(GOOGLE_KEYS_URL))): ReadToken =>
  async (token, rules) => {
    const { payload } = await jwtVerify(token, keys, { ...rules, algorithms: ['RS256'] });
    return payload;
  };

/** For tokens of the Auth emulator. config.mts decides where this may be used. */
export const readUnsignedToken: ReadToken = async (token, rules) =>
  UnsecuredJWT.decode(token, rules).payload;
