import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createZiriritClient,
  type ListPostsOptions,
  type SharePostRequest,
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

const NOT_FOUND = { code: 'not-found', status: 404 };
const NO_POSTS = { posts: [], nextCursor: null };

it.each<[string, ZiriritFetch | undefined]>([
  ['any phone', undefined],
  ['Expo 54 on Android', fetchOfExpoOnAndroid],
])('does all that the contract says on %s', async (_name, fetchOfPhone) => {
  const mina = await openSdk(fetchOfPhone);
  const jun = await openSdk(fetchOfPhone);
  const request: SharePostRequest = {
    shareId: mina.ziririt.createShareId(),
    content: '100 words learned 🎉',
    learningLanguage: 'ko',
    journey: { key: 'words', title: 'My words', category: 'creativity' },
    kind: 'word-count',
    tags: ['beginner', '30-day-challenge'],
    data: { words: 100, course: 'ko-basics', isBest: true },
    isMilestone: true,
    displayName: 'Mina',
  };

  const post = await mina.ziririt.sharePost(request);
  expect(post).toEqual({
    type: 'ziririt',
    id: expect.any(String),
    author: { userId: mina.userId, displayName: 'Mina' },
    content: '100 words learned 🎉',
    photoUrls: [],
    learningLanguage: 'ko',
    journeyTitle: 'My words',
    kind: 'word-count',
    tags: ['beginner', '30-day-challenge'],
    data: { words: 100, course: 'ko-basics', isBest: true },
    isMilestone: true,
    createdAt: expect.any(String),
    reactionsCount: 0,
    isReactedByMe: false,
    isMine: true,
  });
  expect(await mina.ziririt.sharePost(request)).toEqual(post);
  expect(await mina.ziririt.getPost(post.id)).toEqual(post);
  expect(await jun.ziririt.getPost(post.id)).toEqual({ ...post, isMine: false });
  expect(await jun.ziririt.listPosts()).toEqual({
    posts: [{ ...post, isMine: false }],
    nextCursor: null,
  });

  const reacted = { reactionsCount: 1, isReactedByMe: true };
  expect(await jun.ziririt.react(post.id)).toEqual(reacted);
  expect(await jun.ziririt.react(post.id)).toEqual(reacted);
  expect((await jun.ziririt.listPosts()).posts).toMatchObject([reacted]);
  expect(await jun.ziririt.getPost(post.id)).toMatchObject(reacted);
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
  expect(await jun.ziririt.listPosts({ author: mina.userId })).toEqual(NO_POSTS);
  await expect(jun.ziririt.getPost(post.id)).rejects.toMatchObject(NOT_FOUND);
  await expect(jun.ziririt.react(post.id)).rejects.toMatchObject({ code: 'blocked', status: 403 });
  await jun.ziririt.unblockPerson(mina.userId);
  await jun.ziririt.unblockPerson(mina.userId);
  expect(await jun.ziririt.listBlockedPeople()).toEqual({ people: [] });
  expect((await jun.ziririt.listPosts()).posts).toHaveLength(1);

  await mina.ziririt.deletePost(post.id);
  await mina.ziririt.deletePost(post.id);
  expect((await mina.ziririt.listPosts()).posts).toEqual([]);
  await expect(mina.ziririt.getPost(post.id)).rejects.toMatchObject(NOT_FOUND);
  await expect(jun.ziririt.react(post.id)).rejects.toMatchObject(NOT_FOUND);

  // Jun did all of this without sharing anything, and only that makes a profile.
  expect(await readEverythingOf(jun.userId)).toEqual({});

  await mina.ziririt.sharePost({ ...request, shareId: 'another-one' });
  await mina.ziririt.deleteMyData();
  await mina.ziririt.deleteMyData();
  expect(await readEverythingOf(mina.userId)).toEqual({});
  expect((await jun.ziririt.listPosts()).posts).toEqual([]);
});

describe('the list', () => {
  let mina: SdkUser;
  let jun: SdkUser;

  const shareAs = ({ ziririt }: SdkUser, content: string, fields: Partial<SharePostRequest>) =>
    ziririt.sharePost({
      shareId: ziririt.createShareId(),
      content,
      learningLanguage: 'ko',
      ...fields,
    });

  /** What the posts of each page say, until there is no next one. */
  const readPages = async (
    options: ListPostsOptions,
    cursor: string | null = null,
  ): Promise<string[][]> => {
    const { posts, nextCursor } = await mina.ziririt.listPosts({ ...options, cursor });
    const contents = posts.map(({ content }) => content);
    return nextCursor ? [contents, ...(await readPages(options, nextCursor))] : [contents];
  };

  beforeAll(async () => {
    [mina, jun] = [await openSdk(), await openSdk()];
    const streaks = { key: 'streaks', title: 'My streaks' };
    await shareAs(mina, 'A', { kind: 'streak', journey: streaks, tags: ['beginner'] });
    await shareAs(jun, 'B', { kind: 'streak', tags: ['30-day-challenge', 'beginner'] });
    await shareAs(mina, 'C', { kind: 'level' });
    await shareAs(mina, 'D', { kind: 'streak', learningLanguage: 'pt-BR', tags: ['beginner'] });
    await shareAs(mina, 'E', { kind: 'streak', learningLanguage: undefined, journey: streaks });
    await shareAs(mina, 'F', {});
    await shareAs(mina, 'G', { kind: 'streak' });
  });

  it('loads page after page', async () => {
    expect(await readPages({ limit: 3 })).toEqual([['G', 'F', 'E'], ['D', 'C', 'B'], ['A']]);
  });

  it('takes each filter, and those at once that go together', async () => {
    const { userId } = jun;

    expect(await readPages({ learningLanguage: 'pt-br' })).toEqual([['D']]);
    expect(await readPages({ kind: 'streak', limit: 2 })).toEqual([['G', 'E'], ['D', 'B'], ['A']]);
    expect(await readPages({ author: userId })).toEqual([['B']]);
    expect(await readPages({ author: 'me', limit: 4 })).toEqual([
      ['G', 'F', 'E', 'D'],
      ['C', 'A'],
    ]);
    const three = { learningLanguage: 'KO', kind: 'streak', author: 'me' };
    expect(await readPages({ ...three, limit: 1 })).toEqual([['G'], ['A']]);
    expect(await readPages({ ...three, author: userId, kind: 'level' })).toEqual([[]]);

    expect(await readPages({ tag: 'beginner', limit: 2 })).toEqual([['D', 'B'], ['A']]);
    expect(await readPages({ tag: '30-day-challenge' })).toEqual([['B']]);
    const two = { learningLanguage: 'ko', tag: 'beginner' };
    expect(await readPages({ ...two, limit: 1 })).toEqual([['B'], ['A']]);
  });

  it.each([{ kind: 'streak' }, { author: 'me' }])('refuses a tag with %j', async (filter) => {
    await expect(mina.ziririt.listPosts({ tag: 'beginner', ...filter })).rejects.toMatchObject({
      code: 'invalid-request',
      status: 400,
      message: 'tag goes together with learningLanguage, but not with kind or author',
    });
  });

  it('refuses an empty filter, which is a mistake, instead of giving everything', async () => {
    for (const filter of [{ learningLanguage: '' }, { kind: '' }, { tag: '' }, { author: '' }]) {
      await expect(mina.ziririt.listPosts(filter)).rejects.toMatchObject({
        code: 'invalid-request',
        status: 400,
      });
    }
  });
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
  for (const fields of [
    { content: ' ', learningLanguage: 'ko' },
    { content: 'Neither a language nor a journey' },
    { content: 'Hello', learningLanguage: 'ko', data: { __days: 7 } },
    { content: 'Hello', learningLanguage: 'ko', tags: ['beginner', 'beginner'] },
  ]) {
    await expect(ziririt.sharePost({ shareId: 'a', ...fields })).rejects.toMatchObject({
      code: 'invalid-request',
      status: 400,
    });
  }
});
