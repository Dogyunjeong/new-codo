import {
  createLocalJWKSet,
  exportJWK,
  exportSPKI,
  generateKeyPair,
  SignJWT,
  type JWTPayload,
} from 'jose';

export const PROJECT_ID = 'demo-woojoolearn';

export const KEY_ID = 'key-of-google';
const { privateKey, publicKey } = await generateKeyPair('RS256', { extractable: true });

/** Stands in for the keys that Google publishes, so that no test asks Google. */
export const testKeys = createLocalJWKSet({
  keys: [{ ...(await exportJWK(publicKey)), kid: KEY_ID, alg: 'RS256', use: 'sig' }],
});

/** Everybody can have this one. */
export const publicKeyText = await exportSPKI(publicKey);

export const nowInSeconds = (): number => Math.floor(Date.now() / 1000);

/** What Firebase puts in the token of somebody who signed in a minute ago. */
export const toClaims = (partnerUserId: string): JWTPayload => ({
  iss: `https://securetoken.google.com/${PROJECT_ID}`,
  aud: PROJECT_ID,
  sub: partnerUserId,
  user_id: partnerUserId,
  auth_time: nowInSeconds() - 60,
  iat: nowInSeconds() - 60,
  exp: nowInSeconds() + 3540,
  name: 'Mina Kim',
  email: 'mina.kim@example.com',
  email_verified: true,
  firebase: {
    identities: { email: ['mina.kim@example.com'] },
    sign_in_provider: 'password',
  },
});

interface Signature {
  key?: CryptoKey;
  keyId?: string;
}

export const signToken = (
  claims: JWTPayload,
  { key = privateKey, keyId = KEY_ID }: Signature = {},
): Promise<string> =>
  new SignJWT(claims).setProtectedHeader({ alg: 'RS256', kid: keyId, typ: 'JWT' }).sign(key);
