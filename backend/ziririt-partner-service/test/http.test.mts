import { PARTNER_API_PREFIX } from '@base/shared-types';
import type { InjectOptions } from 'fastify';
import type { Firestore } from 'firebase-admin/firestore';
import { describe, expect, it } from 'vitest';
import { createPost, createZiriritUser } from './support/emulator.mts';
import { createTestApp, shareRequest, signIn } from './support/partnerApi.mts';

const app = createTestApp();

const errorAnswer = (statusCode: number, code: string) => ({
  statusCode,
  error: { code, message: expect.any(String) },
});

const send = async (request: InjectOptions) => {
  const response = await app.inject(request);
  return { statusCode: response.statusCode, ...response.json() };
};

it('says that it is healthy, to everybody', async () => {
  expect(await send({ url: '/health' })).toEqual({ statusCode: 200, status: 'healthy' });
});

describe('a phone that sends something where there is no body', () => {
  it.each([
    ['nothing', undefined, {}],
    ['a zero byte without a type', Buffer.from([0]), {}],
    ['an empty body without a type', Buffer.alloc(0), { 'content-length': '0' }],
    ['a zero byte of an unknown type', Buffer.from([0]), { 'content-type': 'application/x-any' }],
  ])('gets the answer of the contract with %s', async (_name, payload, headers) => {
    const { token } = await signIn(app);
    const { id: postId } = await createPost();
    const { id: personId } = await createZiriritUser();
    const statuses = [];

    for (const [method, path] of [
      ['PUT', `/posts/${postId}/reaction`],
      ['DELETE', `/posts/${postId}/reaction`],
      ['PUT', `/blocks/${personId}`],
      ['DELETE', `/blocks/${personId}`],
      ['DELETE', '/posts/gone-already'],
      ['DELETE', '/me'],
    ] as const) {
      const { statusCode } = await app.inject({
        method,
        url: `${PARTNER_API_PREFIX}${path}`,
        headers: { authorization: `Bearer ${token}`, ...headers },
        payload,
      });
      statuses.push(statusCode);
    }

    expect(statuses).toEqual([200, 200, 204, 204, 204, 204]);
  });
});

describe('a request that cannot be read', () => {
  it.each([
    ['broken JSON', '{"shareId":', 'application/json'],
    ['a body that is too long', JSON.stringify({ content: 'a'.repeat(9000) }), 'application/json'],
    ['a dangerous key', '{"__proto__":{"shareId":"a"}}', 'application/json'],
    ['another type', JSON.stringify(shareRequest()), 'text/plain'],
    ['no type', JSON.stringify(shareRequest()), undefined],
  ])('is refused: %s', async (_name, payload, contentType) => {
    const { token } = await signIn(app);

    expect(
      await send({
        method: 'POST',
        url: `${PARTNER_API_PREFIX}/posts`,
        headers: {
          authorization: `Bearer ${token}`,
          ...(contentType && { 'content-type': contentType }),
        },
        payload,
      }),
    ).toEqual(errorAnswer(400, 'invalid-request'));
  });

  it('is refused: a broken address', async () => {
    expect(await send({ url: `${PARTNER_API_PREFIX}/posts/%E0%A4%A` })).toEqual(
      errorAnswer(400, 'invalid-request'),
    );
  });
});

it.each([
  ['GET', '/'],
  ['GET', PARTNER_API_PREFIX],
  ['GET', `${PARTNER_API_PREFIX}/me`],
  ['POST', `${PARTNER_API_PREFIX}/blocks`],
  ['OPTIONS', `${PARTNER_API_PREFIX}/posts`],
] as const)('there is nothing at %s %s', async (method, url) => {
  expect(await send({ method, url })).toEqual(errorAnswer(404, 'not-found'));
});

it('lets no website read its answers', async () => {
  const { token } = await signIn(app);
  const { headers } = await app.inject({
    url: `${PARTNER_API_PREFIX}/posts`,
    headers: { authorization: `Bearer ${token}`, origin: 'https://example.com' },
  });

  expect(Object.keys(headers).filter((name) => name.startsWith('access-control'))).toEqual([]);
});

it('says nothing about an error that it does not know', async () => {
  const brokenDb = {
    collection: () => {
      throw Object.assign(new Error('Secret detail'), { statusCode: 400, code: 'SECRET' });
    },
  } as unknown as Firestore;
  const brokenApp = createTestApp({ db: brokenDb });
  const { call } = await signIn(brokenApp);

  expect(await call('GET', '/posts')).toEqual({
    status: 500,
    body: { error: { code: 'server-error', message: 'Something went wrong' } },
  });
});
