import { afterAll, beforeAll, expect, it } from 'vitest';
import {
  createZiriritClient,
  type ZiriritClient,
  type ZiriritFetch,
} from '../../../packages/ziririt-sdk/src/index.mts';
import { createTestApp, signIn } from './support/partnerApi.mts';
import { readEverythingOf, readStored } from './support/stored.mts';
import { signToken, toClaims } from './support/tokens.mts';

// The SDK as Woojoolearn uses it, against this service on a real port.

const app = createTestApp();
let baseUrl: string;

beforeAll(async () => {
  baseUrl = await app.listen({ host: '127.0.0.1', port: 0 });
});
afterAll(() => app.close());

/** Expo 54 on Android sends one zero byte with a PUT or DELETE that has no body. */
const fetchOfExpoOnAndroid: ZiriritFetch = (url, init) =>
  fetch(url, {
    ...init,
    body: init.method === 'GET' ? undefined : (init.body ?? new Uint8Array([0])),
  });

interface SdkUser {
  userId: string;
  ziririt: ZiriritClient;
}

const openSdk = async (fetchOfPhone?: ZiriritFetch): Promise<SdkUser> => {
  const { userId, token } = await signIn(app);
  const getToken = async () => token;
  return { userId, ziririt: createZiriritClient({ baseUrl, getToken, fetch: fetchOfPhone }) };
};

it.each<[string, ZiriritFetch | undefined]>([
  ['any phone', undefined],
  ['Expo 54 on Android', fetchOfExpoOnAndroid],
])('does all that the contract says on %s', async (_name, fetchOfPhone) => {
  const mina = await openSdk(fetchOfPhone);
  const jun = await openSdk(fetchOfPhone);
  const milestone = {
    shareId: mina.ziririt.createShareId(),
    content: '100 words learned 🎉',
    learningLanguage: 'ko',
    displayName: 'Mina',
  };

  const post = await mina.ziririt.shareMilestone(milestone);
  expect(post).toMatchObject({
    author: { userId: mina.userId, displayName: 'Mina' },
    content: '100 words learned 🎉',
    isMine: true,
  });
  expect(await mina.ziririt.shareMilestone(milestone)).toEqual(post);
  expect(await jun.ziririt.listPosts()).toEqual({
    posts: [{ ...post, isMine: false }],
    nextCursor: null,
  });

  const reacted = { reactionsCount: 1, isReactedByMe: true };
  expect(await jun.ziririt.react(post.id)).toEqual(reacted);
  expect(await jun.ziririt.react(post.id)).toEqual(reacted);
  expect((await jun.ziririt.listPosts()).posts).toMatchObject([reacted]);
  const notReacted = { reactionsCount: 0, isReactedByMe: false };
  expect(await jun.ziririt.undoReaction(post.id)).toEqual(notReacted);
  expect(await jun.ziririt.undoReaction(post.id)).toEqual(notReacted);

  await jun.ziririt.reportPost(post.id, 'spam');
  await jun.ziririt.reportPost(post.id, 'other');
  expect(await readStored(`reports/${jun.userId}_${post.id}`)).toMatchObject({ reason: 'spam' });

  await jun.ziririt.blockPerson(mina.userId);
  await jun.ziririt.blockPerson(mina.userId);
  expect(await jun.ziririt.listBlockedPeople()).toEqual({
    people: [{ userId: mina.userId, displayName: 'Mina' }],
  });
  expect((await jun.ziririt.listPosts()).posts).toEqual([]);
  await expect(jun.ziririt.react(post.id)).rejects.toMatchObject({ code: 'blocked', status: 403 });
  await jun.ziririt.unblockPerson(mina.userId);
  await jun.ziririt.unblockPerson(mina.userId);
  expect(await jun.ziririt.listBlockedPeople()).toEqual({ people: [] });
  expect((await jun.ziririt.listPosts()).posts).toHaveLength(1);

  await mina.ziririt.deletePost(post.id);
  await mina.ziririt.deletePost(post.id);
  expect((await mina.ziririt.listPosts()).posts).toEqual([]);
  await expect(jun.ziririt.react(post.id)).rejects.toMatchObject({ code: 'not-found' });

  // Jun did all of this without sharing anything, and only that makes a profile.
  expect(await readEverythingOf(jun.userId)).toEqual({});

  await mina.ziririt.shareMilestone({ ...milestone, shareId: 'another-one' });
  await mina.ziririt.deleteMyData();
  await mina.ziririt.deleteMyData();
  expect(await readEverythingOf(mina.userId)).toEqual({});
  expect((await jun.ziririt.listPosts()).posts).toEqual([]);
});

it('loads page after page', async () => {
  const { ziririt } = await openSdk();
  for (const content of ['First', 'Second', 'Third']) {
    const shareId = ziririt.createShareId();
    await ziririt.shareMilestone({ shareId, content, learningLanguage: 'ko' });
  }

  const newest = await ziririt.listPosts({ limit: 2 });
  const oldest = await ziririt.listPosts({ limit: 2, cursor: newest.nextCursor });

  expect(newest.posts.map(({ content }) => content)).toEqual(['Third', 'Second']);
  expect(oldest.posts.map(({ content }) => content)).toEqual(['First']);
  expect(oldest.nextCursor).toBeNull();
});

it('goes on with a new token when the old one is over', async () => {
  const claims = toClaims('somebody-with-an-old-token');
  const oldToken = await signToken({ ...claims, exp: 1 });
  const newToken = await signToken(claims);
  const ziririt = createZiriritClient({
    baseUrl,
    getToken: async (forceRefresh) => (forceRefresh ? newToken : oldToken),
  });

  expect(await ziririt.listBlockedPeople()).toEqual({ people: [] });
});

it('passes on why a call was refused', async () => {
  const guest = await signToken({
    ...toClaims('a-guest'),
    firebase: { sign_in_provider: 'anonymous' },
  });
  const ofGuest = createZiriritClient({ baseUrl, getToken: async () => guest });
  const { ziririt } = await openSdk();

  await expect(ofGuest.listPosts()).rejects.toMatchObject({
    code: 'account-required',
    status: 403,
  });
  await expect(
    ziririt.shareMilestone({ shareId: 'a', content: ' ', learningLanguage: 'ko' }),
  ).rejects.toMatchObject({ code: 'invalid-request', status: 400 });
});
