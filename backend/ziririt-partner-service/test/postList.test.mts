import { FileTypes, PARTNER_PAGE_DEFAULT_LIMIT, type PartnerPost } from '@base/shared-types';
import { Timestamp } from 'firebase-admin/firestore';
import { beforeEach, describe, expect, it } from 'vitest';
import { createPost, createZiriritUser, getTestDb } from './support/emulator.mts';
import { createTestApp, share, signIn, type SignedInLearner } from './support/partnerApi.mts';

const app = createTestApp();
let mina: SignedInLearner;

// The list holds everybody's posts, so each test starts without those of the one before.
beforeEach(async () => {
  await getTestDb().recursiveDelete(getTestDb().collection('posts'));
  mina = await signIn(app);
});

const FIRST_TIME = Date.UTC(2026, 0, 1);

/** A post that was shared the given number of minutes after the first one. */
const postAt = (minute: number, overrides: Parameters<typeof createPost>[0] = {}) =>
  createPost({
    id: `post-${minute}`,
    createdAt: new Date(FIRST_TIME + minute * 60_000),
    ...overrides,
  });

const getPage = async (query = ''): Promise<{ ids: string[]; nextCursor: string | null }> => {
  const { status, body } = await mina.call('GET', `/posts${query}`);
  expect(status).toBe(200);
  return { ids: body.posts.map(({ id }: PartnerPost) => id), nextCursor: body.nextCursor };
};

/** The ids on each page, until there is no next one. */
const getAllPages = async (limit: number, cursor: string | null = null): Promise<string[][]> => {
  const { ids, nextCursor } = await getPage(`?limit=${limit}${cursor ? `&cursor=${cursor}` : ''}`);
  return nextCursor ? [ids, ...(await getAllPages(limit, nextCursor))] : [ids];
};

const block = (blockerId: string, blockedId: string) =>
  getTestDb()
    .doc(`blocks/${blockerId}_${blockedId}`)
    .set({ blockerId, blockedId, createdAt: new Date() });

describe('the posts', () => {
  it('have all that the partner app shows', async () => {
    const author = await createZiriritUser({ displayName: 'Jun', avatarUrl: 'https://a.b/c.png' });
    await postAt(1, {
      userId: author.id,
      content: 'By Jun',
      mediaFiles: [
        { type: FileTypes.MediaType.IMAGE, originalUrl: 'https://a.b/step.png' },
        { type: FileTypes.MediaType.VIDEO, originalUrl: 'https://a.b/step.mp4' },
      ],
      learningLanguage: undefined,
      journeyTitle: 'My streaks',
      partnerKind: 'streak',
      partnerTags: ['seven-days', 'beginner'],
      partnerData: { days: 7 },
      likesCount: 2,
    });
    await getTestDb().doc(`posts/post-1/likes/${mina.userId}`).set({ userId: mina.userId });
    await getTestDb().doc('posts/post-1/likes/somebody').set({ userId: 'somebody' });
    const own = await share(mina, { content: 'By Mina', displayName: 'Mina' });
    await getTestDb().doc(`posts/${own.id}`).update({ likesCount: 1 });
    await getTestDb().doc(`posts/${own.id}/likes/somebody`).set({ userId: 'somebody' });

    expect(await mina.call('GET', '/posts')).toEqual({
      status: 200,
      body: {
        posts: [
          { ...own, reactionsCount: 1, isReactedByMe: false, isMine: true },
          {
            type: 'ziririt',
            id: 'post-1',
            author: { userId: author.id, displayName: 'Jun', avatarUrl: 'https://a.b/c.png' },
            content: 'By Jun',
            photoUrls: ['https://a.b/step.png'],
            journeyTitle: 'My streaks',
            kind: 'streak',
            tags: ['seven-days', 'beginner'],
            data: { days: 7 },
            isMilestone: true,
            createdAt: '2026-01-01T00:01:00.000Z',
            reactionsCount: 2,
            isReactedByMe: true,
            isMine: false,
          },
        ],
        nextCursor: null,
      },
    });
  });

  it('are none at first, also for somebody who never shared', async () => {
    expect(await mina.call('GET', '/posts')).toEqual({
      status: 200,
      body: { posts: [], nextCursor: null },
    });
    expect((await getTestDb().doc(`users/${mina.userId}`).get()).exists).toBe(false);
  });

  it('leave out private ones, also the own, and all that Ziririt or another app made', async () => {
    await postAt(1);
    await postAt(2, { isPrivate: true });
    await postAt(3, { isPrivate: true, isStepPrivate: true, userId: mina.userId });
    await postAt(4, { source: undefined });
    await postAt(5, { source: 'another-app' });
    await postAt(6, { source: undefined, userId: mina.userId });
    await getTestDb().doc('posts/post-7').set({ source: 'woojoolearn', createdAt: new Date() });

    expect(await getPage()).toEqual({ ids: ['post-1'], nextCursor: null });
  });
});

describe('the pages', () => {
  it('follow each other, newest first', async () => {
    for (const minute of [3, 1, 5, 2, 4]) {
      await postAt(minute);
    }

    expect(await getAllPages(2)).toEqual([['post-5', 'post-4'], ['post-3', 'post-2'], ['post-1']]);
    expect(await getAllPages(5)).toEqual([['post-5', 'post-4', 'post-3', 'post-2', 'post-1']]);
  });

  it(`hold ${PARTNER_PAGE_DEFAULT_LIMIT} when no limit is given`, async () => {
    for (let minute = 1; minute <= PARTNER_PAGE_DEFAULT_LIMIT + 1; minute += 1) {
      await postAt(minute);
    }

    const { ids, nextCursor } = await getPage();
    expect(ids).toHaveLength(PARTNER_PAGE_DEFAULT_LIMIT);
    expect(await getPage(`?cursor=${nextCursor}`)).toEqual({ ids: ['post-1'], nextCursor: null });
  });

  it('do not lose posts of the same moment', async () => {
    await Promise.all(['a', 'b', 'c', 'd'].map((id) => postAt(1, { id })));
    // Between two milliseconds, as a server timestamp can be.
    const createdAt = new Timestamp(FIRST_TIME / 1000 + 60, 400_000);
    await Promise.all(
      ['e', 'f'].map(async (id) => {
        await postAt(1, { id });
        await getTestDb().doc(`posts/${id}`).update({ createdAt });
      }),
    );

    expect(await getAllPages(1)).toEqual([['f'], ['e'], ['d'], ['c'], ['b'], ['a']]);
  });

  it('stay the same when posts are added or deleted meanwhile', async () => {
    for (const minute of [1, 2, 3, 4]) {
      await postAt(minute);
    }

    const { ids, nextCursor } = await getPage('?limit=2');
    expect(ids).toEqual(['post-4', 'post-3']);
    await postAt(5);
    await getTestDb().doc('posts/post-3').delete();

    expect(await getPage(`?limit=2&cursor=${nextCursor}`)).toEqual({
      ids: ['post-2', 'post-1'],
      nextCursor: null,
    });
  });
});

describe('a block', () => {
  it.each([
    ['by the learner', (other: string) => block(mina.userId, other)],
    ['of the learner', (other: string) => block(other, mina.userId)],
  ])('%s hides the other person, and the pages still fill', async (_name, addBlock) => {
    const other = await createZiriritUser();
    for (const minute of [1, 4, 6]) {
      await postAt(minute);
    }
    for (const minute of [2, 3, 5, 7, 8, 9]) {
      await postAt(minute, { userId: other.id });
    }
    await addBlock(other.id);

    expect(await getAllPages(2)).toEqual([['post-6', 'post-4'], ['post-1']]);
    expect(await getAllPages(3)).toEqual([['post-6', 'post-4', 'post-1']]);
  });

  it('also finds the posts behind hundreds of a hidden person', async () => {
    const other = await createZiriritUser();
    const minutes = Array.from({ length: 450 }, (_, index) => index + 10);
    await Promise.all([postAt(1), postAt(2), postAt(500)]);
    await Promise.all(minutes.map((minute) => postAt(minute, { userId: other.id })));
    await block(mina.userId, other.id);

    expect(await getAllPages(1)).toEqual([['post-500'], ['post-2'], ['post-1']]);
    expect(await getAllPages(2)).toEqual([['post-500', 'post-2'], ['post-1']]);
  });

  it('between two others changes nothing', async () => {
    const other = await createZiriritUser();
    await postAt(1, { userId: other.id });
    await block('somebody', other.id);

    expect(await getPage()).toEqual({ ids: ['post-1'], nextCursor: null });
  });
});

describe('a request that is not valid', () => {
  it.each([
    'limit=0',
    'limit=51',
    'limit=-1',
    'limit=1.5',
    'limit=ten',
    'limit=',
    'limit=5&limit=6',
    'cursor=',
    'cursor=abc',
    'cursor=1767225600_0',
    'cursor=1767225600_0_',
    'cursor=1767225600_0_a%2Fb',
    'cursor=1767225600_0___id__',
    'cursor=-5_0_post-1',
    'cursor=1767225600_1000000000_post-1',
    'cursor=999999999999_0_post-1',
    'cursor=1767225600_0_a&cursor=1767225600_0_b',
  ])('%s is refused', async (query) => {
    expect(await mina.call('GET', `/posts?${query}`)).toEqual({
      status: 400,
      body: { error: { code: 'invalid-request', message: expect.any(String) } },
    });
  });
});
