import { randomUUID } from 'node:crypto';
import { generateKeyPair, SignJWT, UnsecuredJWT, type JWTPayload } from 'jose';
import { describe, expect, it } from 'vitest';
import { createLearnerIdentification } from '../src/login.mts';
import { createSignedTokenReader, readUnsignedToken } from '../src/loginTokens.mts';
import { callApi, createTestApp } from './support/partnerApi.mts';
import {
  KEY_ID,
  nowInSeconds,
  PROJECT_ID,
  publicKeyText,
  signToken,
  toClaims,
} from './support/tokens.mts';

const app = createTestApp();

const listWith = (token: string | null) => callApi(app, token, ['GET', '/posts']);

const refusal = (status: number, code: string) => ({
  status,
  body: { error: { code, message: expect.any(String) } },
});

const claimsWith = (overrides: JWTPayload): JWTPayload => ({
  ...toClaims(randomUUID()),
  ...overrides,
});

const OTHER_ISSUER = 'https://securetoken.google.com/demo-ziririt';

it('lets somebody in with a token of their Woojoolearn login', async () => {
  expect(await listWith(await signToken(claimsWith({})))).toMatchObject({ status: 200 });
});

describe('who is not signed in', () => {
  it.each<[string, () => string | Promise<string>]>([
    ['text that is no token', () => 'abc'],
    ['three parts that are no token', () => 'a.b.c'],
    [
      'a token that somebody else signed with the key id of Google',
      async () => {
        const { privateKey } = await generateKeyPair('RS256');
        return signToken(claimsWith({}), { key: privateKey });
      },
    ],
    ['a key that Google does not have', () => signToken(claimsWith({}), { keyId: 'other-key' })],
    ['a token without a signature', () => new UnsecuredJWT(claimsWith({})).encode()],
    [
      'a signature that was cut off',
      async () => (await signToken(claimsWith({}))).replace(/[^.]+$/, ''),
    ],
    [
      'a token that was changed after it was signed',
      async () => {
        const [header, , signature] = (await signToken(claimsWith({}))).split('.');
        const claims = Buffer.from(JSON.stringify(claimsWith({}))).toString('base64url');
        return [header, claims, signature].join('.');
      },
    ],
    [
      'a signature made with the public key of Google',
      () =>
        new SignJWT(claimsWith({}))
          .setProtectedHeader({ alg: 'HS256', kid: KEY_ID })
          .sign(new TextEncoder().encode(publicKeyText)),
    ],
  ])('%s', async (_name, createToken) => {
    expect(await listWith(await createToken())).toEqual(refusal(401, 'not-signed-in'));
  });

  it.each<[string, JWTPayload]>([
    ['another project', { aud: 'demo-ziririt', iss: OTHER_ISSUER }],
    ['only the audience of another project', { aud: 'demo-ziririt' }],
    ['only the issuer of another project', { iss: OTHER_ISSUER }],
    ['an issuer that is not Firebase', { iss: 'https://accounts.google.com' }],
    ['more than one audience', { aud: [PROJECT_ID, 'demo-ziririt'] }],
    ['a time that is over', { iat: nowInSeconds() - 3700, exp: nowInSeconds() - 100 }],
    ['no end', { exp: undefined }],
    ['an end that Firebase never gives', { iat: nowInSeconds() - 90_000 }],
    ['a start that is still to come', { iat: nowInSeconds() + 300 }],
    ['no start', { iat: undefined }],
    ['a sign-in that is still to come', { auth_time: nowInSeconds() + 300 }],
    ['no sign-in', { auth_time: undefined }],
    ['a sign-in that is no time', { auth_time: 'yesterday' }],
    ['no user', { sub: undefined }],
    ['an empty user', { sub: '' }],
    ['no way of signing in', { firebase: undefined }],
  ])('a token with %s', async (_name, overrides) => {
    expect(await listWith(await signToken(claimsWith(overrides)))).toEqual(
      refusal(401, 'not-signed-in'),
    );
  });

  it.each([undefined, '', 'Bearer', 'Bearer ', 'Basic bWluYTpwYXNz', 'Bearer a b'])(
    'the header %j',
    async (authorization) => {
      const { statusCode, body } = await app.inject({
        url: '/api/partner/v1/posts',
        headers: authorization === undefined ? {} : { authorization },
      });
      expect({ status: statusCode, body: JSON.parse(body) }).toEqual(refusal(401, 'not-signed-in'));
    },
  );
});

it('asks guests for an account', async () => {
  const guest = claimsWith({ firebase: { identities: {}, sign_in_provider: 'anonymous' } });
  const token = await signToken(guest);

  for (const request of [
    ['GET', '/posts'],
    ['POST', '/posts', {}],
    ['DELETE', '/me'],
  ] as const) {
    expect(await callApi(app, token, [...request])).toEqual(refusal(403, 'account-required'));
  }
});

it('blames nobody when the keys of Google cannot be loaded', async () => {
  const withoutKeys = createTestApp({
    identifyLearner: createLearnerIdentification(
      createSignedTokenReader(() => Promise.reject(new TypeError('fetch failed'))),
      new Map([[PROJECT_ID, 'woojoolearn']]),
    ),
  });

  expect(await callApi(withoutKeys, await signToken(claimsWith({})), ['GET', '/posts'])).toEqual(
    refusal(500, 'server-error'),
  );
});

describe('with the Auth emulator', () => {
  const emulatorApp = createTestApp({
    identifyLearner: createLearnerIdentification(
      readUnsignedToken,
      new Map([[PROJECT_ID, 'woojoolearn']]),
    ),
  });
  const listWithUnsigned = (claims: JWTPayload) =>
    callApi(emulatorApp, new UnsecuredJWT(claims).encode(), ['GET', '/posts']);

  it('takes tokens without a signature', async () => {
    expect(await listWithUnsigned(claimsWith({}))).toMatchObject({ status: 200 });
  });

  it.each<[string, JWTPayload]>([
    ['another project', { aud: 'demo-ziririt', iss: OTHER_ISSUER }],
    ['a time that is over', { exp: nowInSeconds() - 100 }],
    ['an empty user', { sub: '' }],
  ])('still refuses one with %s', async (_name, overrides) => {
    expect(await listWithUnsigned(claimsWith(overrides))).toEqual(refusal(401, 'not-signed-in'));
  });
});
