import type { Firestore } from 'firebase-admin/firestore';
import { beforeEach, expect, it } from 'vitest';
import { loggerOptions } from '../src/logging.mts';
import { getTestDb } from './support/emulator.mts';
import { callApi, createTestApp, share, shareRequest, signIn } from './support/partnerApi.mts';
import { readStored } from './support/stored.mts';
import { signToken, toClaims } from './support/tokens.mts';

let lines: string[] = [];
const logger = { ...loggerOptions, stream: { write: (line: string) => void lines.push(line) } };
const app = createTestApp({ logger });

beforeEach(() => {
  lines = [];
});

const readLog = (): Record<string, unknown>[] => lines.map((line) => JSON.parse(line));

it('has one line for a request, which tells nothing about the person', async () => {
  const mina = await signIn(app);
  const post = await share(mina, {
    shareId: 'my-share',
    content: 'My words',
    displayName: 'My name',
  });
  await mina.call('DELETE', `/posts/${post.id}`);

  expect(readLog()).toMatchObject([
    { msg: 'Request answered', method: 'POST', route: '/api/partner/v1/posts', status: 200 },
    { msg: 'Request answered', route: '/api/partner/v1/posts/:postId', status: 204 },
  ]);
  [mina.token, mina.partnerUserId, mina.userId, post.id, 'my-share', 'My words', 'My name'].forEach(
    (secret) => expect(lines.join()).not.toContain(secret),
  );
  // Its own address and the one of the phone.
  expect(lines.join()).not.toContain('127.0.0.1');
});

it('tells why a login was refused, but not whose it was', async () => {
  const claims = toClaims('partner-user');
  const tokens = [
    await signToken({ ...claims, aud: 'demo-other' }),
    await signToken({ ...claims, exp: 1 }),
  ];
  for (const token of [null, ...tokens]) {
    await callApi(app, token, ['GET', '/posts']);
  }

  expect(readLog().filter(({ msg }) => msg === 'Login refused')).toMatchObject([
    { reason: 'no token' },
    { reason: 'ERR_JWT_CLAIM_VALIDATION_FAILED (aud)' },
    { reason: 'ERR_JWT_EXPIRED' },
  ]);
  [...tokens, 'partner-user', 'mina.kim', 'Mina Kim'].forEach((secret) =>
    expect(lines.join()).not.toContain(secret),
  );
});

it('tells where an unknown error happened, without its words', async () => {
  const brokenDb = {
    collection: () => {
      throw Object.assign(new TypeError('No document\nof mina.kim@example.com'), {
        code: 13,
        payload: { email: 'mina.kim@example.com' },
      });
    },
  } as unknown as Firestore;
  const brokenApp = createTestApp({ db: brokenDb, logger });
  const { call } = await signIn(brokenApp);
  await call('GET', '/posts');

  expect(readLog()).toMatchObject([
    {
      level: 50,
      msg: 'Request failed',
      err: { type: 'TypeError', code: 13, stack: expect.stringContaining('partnerContext.mts') },
    },
    { msg: 'Request answered', status: 500 },
  ]);
  expect(lines.join()).not.toContain('mina.kim');
});

it('tells that somebody else took an id, and not who', async () => {
  const mina = await signIn(app);
  const { id } = await share(mina);
  const { journeyId } = (await readStored(`posts/${id}`))!;
  await getTestDb().doc(`journeys/${journeyId}`).update({ userId: 'a-ziririt-user' });
  lines = [];
  await mina.call('POST', '/posts', shareRequest());

  expect(readLog()).toMatchObject([
    { level: 50, err: { type: 'ForeignDocumentError', code: 'journeys' } },
    { msg: 'Request answered', status: 500 },
  ]);
  [mina.userId, journeyId, 'a-ziririt-user'].forEach((secret) =>
    expect(lines.join()).not.toContain(secret),
  );
});
