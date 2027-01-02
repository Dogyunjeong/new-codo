import {
  PARTNER_API_PREFIX,
  PARTNER_DATA_MAX_LENGTH,
  PARTNER_DISPLAY_NAME_MAX_LENGTH,
  PARTNER_JOURNEY_TITLE_MAX_LENGTH,
  PARTNER_TAGS_MAX_COUNT,
  STEP_CONTENT_MAX_LENGTH,
} from '@base/shared-types';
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

/** JSON in which every character of every text takes six bytes. */
const toEscapedJson = (value: unknown): string => {
  if (typeof value === 'string') {
    const escaped = value.split('').map((character) => {
      const code = character.charCodeAt(0).toString(16).padStart(4, '0');
      return `\\u${code}`;
    });
    return `"${escaped.join('')}"`;
  }

  if (Array.isArray(value)) {
    return `[${value.map(toEscapedJson).join(',')}]`;
  }

  const fields = Object.entries(value as object).map(
    ([name, field]) => `${toEscapedJson(name)}:${toEscapedJson(field)}`,
  );
  return `{${fields.join(',')}}`;
};

it('has room for the longest share, also when every character is escaped', async () => {
  const { call } = await signIn(app);
  const note = 'a'.repeat(PARTNER_DATA_MAX_LENGTH - JSON.stringify({ note: '' }).length);
  const tags = Array.from({ length: PARTNER_TAGS_MAX_COUNT }, (_, index) =>
    `${index}`.padEnd(40, 'a'),
  );
  const request = shareRequest({
    shareId: 'a'.repeat(64),
    content: '가'.repeat(STEP_CONTENT_MAX_LENGTH),
    learningLanguage: 'zh-Hant-TW',
    journey: {
      key: 'a'.repeat(40),
      title: '나'.repeat(PARTNER_JOURNEY_TITLE_MAX_LENGTH),
      category: 'mindfulness',
    },
    kind: 'a'.repeat(40),
    tags,
    data: { note },
    displayName: '다'.repeat(PARTNER_DISPLAY_NAME_MAX_LENGTH),
  });
  const body = toEscapedJson(request);

  expect(body.length).toBeGreaterThan(18_000);
  expect(await call('POST', '/posts', body)).toMatchObject({
    status: 200,
    body: { content: request.content, tags, data: { note } },
  });
});

describe('a request that cannot be read', () => {
  // The spaces around a text do not count, so only its length is wrong.
  const longShare = shareRequest({ content: 'Hello'.padEnd(21_000) });

  it.each([
    ['broken JSON', '{"shareId":', 'application/json'],
    ['a body that is too long', JSON.stringify(longShare), 'application/json'],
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
