import { beforeEach, describe, expect, it } from 'vitest';
import { deletePost } from '../src/deletion.mts';
import { sharePost } from '../src/sharing.mts';
import { likeInApp } from './support/appActions.mts';
import { createZiriritUser, getTestDb } from './support/emulator.mts';
import { breakAfterNextChange, runEveryTransactionTwice } from './support/interruptions.mts';
import {
  createTestApp,
  share,
  shareRequest,
  signIn,
  type SignedInLearner,
} from './support/partnerApi.mts';
import { readCountsOf, readEverythingOf, readStored } from './support/stored.mts';
import { readDocumentsWith } from './support/storedDocuments.mts';

const app = createTestApp();
let mina: SignedInLearner;

beforeEach(async () => {
  mina = await signIn(app);
});

const STREAKS = { key: 'streaks', title: 'My streaks' };

/** A share that is only about the journey, and about no language. */
const shareInto = (journey: object, overrides: Record<string, unknown> = {}) =>
  share(mina, { learningLanguage: undefined, journey, ...overrides });

const readJourneyOf = async (postId: string) => {
  const { journeyId } = (await readStored(`posts/${postId}`))!;
  return (await readStored(`journeys/${journeyId}`))!;
};

const ONE_STREAK = {
  user: { journeys: 1, steps: 1 },
  usernames: 1,
  journeys: [['My streaks', 1]],
  posts: 1,
};

describe('the first share in a journey of the app’s own', () => {
  it('makes that journey and the post', async () => {
    const post = await shareInto(
      { key: 'streaks', title: '  My Streaks 🔥 ', category: 'health' },
      {
        content: 'Seven days in a row!',
        kind: 'streak',
        tags: ['seven-days', 'beginner'],
        data: { days: 7, isBest: true },
        isMilestone: true,
        displayName: 'Mina',
      },
    );
    const stored = await readEverythingOf(mina.userId);
    const [, , journeyPath, postPath] = Object.keys(stored);
    const journeyId = journeyPath.replace('journeys/', '');
    const now = expect.any(Date);

    expect(Object.keys(stored)).toHaveLength(4);
    expect(journeyId).toMatch(/^wjl_[0-9a-f]{32}$/);
    expect(stored[journeyPath]).toStrictEqual({
      id: journeyId,
      userId: mina.userId,
      title: 'My Streaks 🔥',
      titleLower: 'my streaks 🔥',
      category: 'health',
      community: 'language-learning',
      isPrivate: false,
      stepsCount: 1,
      lastStepAt: stored[postPath].happenedAt,
      createdAt: now,
      updatedAt: now,
    });
    expect(stored[postPath]).toStrictEqual({
      id: post.id,
      userId: mina.userId,
      journeyId,
      journeyTitle: 'My Streaks 🔥',
      journeyCategory: 'health',
      journeyCommunity: 'language-learning',
      source: 'woojoolearn',
      partnerKind: 'streak',
      partnerTags: ['seven-days', 'beginner'],
      partnerData: { days: 7, isBest: true },
      content: 'Seven days in a row!',
      mediaFiles: [],
      hashtags: [],
      moment: null,
      isMilestone: true,
      isPrivate: false,
      isStepPrivate: false,
      likesCount: 0,
      commentsCount: 0,
      happenedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    expect(post).toStrictEqual({
      type: 'ziririt',
      id: postPath.replace('posts/', ''),
      author: { userId: mina.userId, displayName: 'Mina' },
      content: 'Seven days in a row!',
      photoUrls: [],
      journeyTitle: 'My Streaks 🔥',
      kind: 'streak',
      tags: ['seven-days', 'beginner'],
      data: { days: 7, isBest: true },
      isMilestone: true,
      createdAt: stored[postPath].createdAt.toISOString(),
      reactionsCount: 0,
      isReactedByMe: false,
      isMine: true,
    });
  });

  it('is about learning when the app names no category', async () => {
    const { id } = await shareInto(STREAKS);

    expect(await readJourneyOf(id)).toMatchObject({ category: 'learning' });
    expect(await readStored(`posts/${id}`)).toMatchObject({ journeyCategory: 'learning' });
  });
});

describe('the journey', () => {
  it('decides where a post goes that has a language too', async () => {
    const post = await shareInto(STREAKS, { learningLanguage: 'pt-br' });

    expect(post).toMatchObject({ learningLanguage: 'pt-BR', journeyTitle: 'My streaks' });
    expect(await readStored(`posts/${post.id}`)).toMatchObject({ learningLanguage: 'pt-BR' });
    expect(await readCountsOf(mina.userId)).toEqual(ONE_STREAK);
  });

  it('is never the one of a language, whatever its key is', async () => {
    await share(mina, { learningLanguage: 'ko' });
    await shareInto({ key: 'ko', title: 'Hangul every day' });
    await shareInto({ key: 'ko', title: 'Hangul every day' }, { learningLanguage: 'ko' });

    expect(await readCountsOf(mina.userId)).toEqual({
      user: { journeys: 2, steps: 3 },
      usernames: 1,
      journeys: [
        ['Hangul every day', 2],
        ['Learning Korean', 1],
      ],
      posts: 3,
    });
  });

  it('is another one for each key and each learner', async () => {
    const jun = await signIn(app);
    const posts = [
      await shareInto(STREAKS),
      await shareInto({ key: 'streaks-', title: 'My streaks' }),
      await share(jun, { journey: STREAKS }),
    ];
    const journeys = await Promise.all(posts.map(({ id }) => readJourneyOf(id)));

    expect(new Set(journeys.map(({ id }) => id)).size).toBe(3);
    expect(journeys.map(({ userId }) => userId)).toEqual([mina.userId, mina.userId, jun.userId]);
    journeys.forEach((journey) => expect(journey).toMatchObject({ stepsCount: 1 }));
  });

  it('keeps the title and category of its first share, and gives them to every post', async () => {
    const first = await shareInto({ ...STREAKS, category: 'health' });
    const createdJourney = await readJourneyOf(first.id);
    const second = await shareInto({ key: 'streaks', title: 'Other words', category: 'career' });
    const third = await shareInto({ key: 'streaks', title: 'My streaks' });

    expect(await readJourneyOf(first.id)).toEqual({
      ...createdJourney,
      stepsCount: 3,
      lastStepAt: new Date(third.createdAt),
      updatedAt: new Date(third.createdAt),
    });
    for (const { id, journeyTitle } of [first, second, third]) {
      expect(journeyTitle).toBe('My streaks');
      expect(await readStored(`posts/${id}`)).toMatchObject({
        journeyId: createdJourney.id,
        journeyTitle: 'My streaks',
        journeyCategory: 'health',
      });
    }
  });

  it('gives its stored title also when that was changed by hand', async () => {
    const { id } = await shareInto(STREAKS);
    const { id: journeyId } = await readJourneyOf(id);
    await getTestDb()
      .doc(`journeys/${journeyId}`)
      .update({ title: 'Corrected', category: 'other' });

    const next = await shareInto(STREAKS);
    expect(next.journeyTitle).toBe('Corrected');
    expect(await readStored(`posts/${next.id}`)).toMatchObject({ journeyCategory: 'other' });
  });

  it('keeps its posts hidden when it was made private', async () => {
    const { id } = await shareInto(STREAKS);
    const { id: journeyId } = await readJourneyOf(id);
    await getTestDb().doc(`journeys/${journeyId}`).update({ isPrivate: true });

    const next = await shareInto(STREAKS);
    expect(await readStored(`posts/${next.id}`)).toMatchObject({ isPrivate: true });
  });
});

describe('the same share again', () => {
  it('gives the stored post and changes nothing, whatever else it says', async () => {
    const post = await shareInto(STREAKS, { shareId: 'day-7', kind: 'streak', data: { days: 7 } });
    const stored = await readEverythingOf(mina.userId);
    const other = {
      shareId: 'day-7',
      kind: 'level',
      tags: ['level-3'],
      data: { level: 3 },
      isMilestone: true,
      learningLanguage: 'ko',
    };

    expect(await shareInto({ key: 'streaks', title: 'Other words' }, other)).toEqual(post);
    expect(await shareInto({ key: 'levels', title: 'My levels' }, other)).toEqual(post);
    expect(await shareInto(STREAKS, { ...other, journey: undefined })).toEqual(post);
    expect(await readEverythingOf(mina.userId)).toEqual(stored);
  });

  it('is saved once when the answer got lost and the library tries again', async () => {
    const ctx = { ...mina, db: runEveryTransactionTwice(mina.db) };
    const request = { shareId: 'day-7', content: 'Seven days', journey: STREAKS };

    expect(await sharePost(ctx, request)).toMatchObject({ journeyTitle: 'My streaks' });
    expect(await readCountsOf(mina.userId)).toEqual(ONE_STREAK);
  });

  it('is saved once when it comes several times at once', async () => {
    const posts = await Promise.all(
      Array.from({ length: 6 }, () => shareInto(STREAKS, { shareId: 'day-7' })),
    );

    posts.forEach((post) => expect(post).toEqual(posts[0]));
    expect(await readCountsOf(mina.userId)).toEqual(ONE_STREAK);
  });
});

it('makes one journey with one title when several first shares come at once', async () => {
  const titles = ['One', 'Two', 'Three', 'Four', 'Five'];
  const posts = await Promise.all([
    ...titles.map((title) => shareInto({ key: 'streaks', title })),
    share(mina, { learningLanguage: 'ko' }),
  ]);
  const [{ journeyTitle }, ...others] = posts.slice(0, titles.length);
  const { journeys, ...counts } = await readCountsOf(mina.userId);

  expect(titles).toContain(journeyTitle);
  expect(new Set(others.map((post) => post.journeyTitle))).toEqual(new Set([journeyTitle]));
  expect(Object.fromEntries(journeys)).toEqual({ [journeyTitle]: 5, 'Learning Korean': 1 });
  expect(counts).toEqual({ user: { journeys: 2, steps: 6 }, usernames: 1, posts: 6 });
  for (const { id } of posts.slice(0, titles.length)) {
    expect(await readStored(`posts/${id}`)).toMatchObject({ journeyTitle });
  }
});

it('puts nothing in a journey of somebody else, and does not show its title', async () => {
  const { id } = await shareInto(STREAKS);
  const { id: journeyId } = await readJourneyOf(id);
  await mina.call('DELETE', '/me');
  const journey = { userId: 'a-ziririt-user', title: 'Secret', isPrivate: true, stepsCount: 7 };
  await getTestDb().doc(`journeys/${journeyId}`).set(journey);

  const request = shareRequest({ learningLanguage: undefined, journey: STREAKS });
  expect(await mina.call('POST', '/posts', request)).toEqual({
    status: 500,
    body: { error: { code: 'server-error', message: 'Something went wrong' } },
  });
  expect(await readStored(`journeys/${journeyId}`)).toEqual(journey);
  expect(await readEverythingOf(mina.userId)).toEqual({});
});

describe('deleting', () => {
  it('a post takes it out of its journey, which keeps its title', async () => {
    const first = await shareInto(STREAKS);
    const last = await shareInto(STREAKS, { shareId: 'day-7' });
    await share(mina, { learningLanguage: 'ko' });
    expect((await readJourneyOf(first.id)).lastStepAt).toEqual(new Date(last.createdAt));

    await mina.call('DELETE', `/posts/${last.id}`);
    expect(await readJourneyOf(first.id)).toMatchObject({
      stepsCount: 1,
      lastStepAt: new Date(first.createdAt),
    });
    const { journeyId } = (await readStored(`posts/${first.id}`))!;
    await mina.call('DELETE', `/posts/${first.id}`);
    expect(await readStored(`journeys/${journeyId}`)).toMatchObject({
      title: 'My streaks',
      stepsCount: 0,
      lastStepAt: null,
    });
    expect(await readCountsOf(mina.userId)).toMatchObject({
      user: { journeys: 2, steps: 1 },
      journeys: [
        ['Learning Korean', 1],
        ['My streaks', 0],
      ],
      posts: 1,
    });

    const again = await shareInto({ key: 'streaks', title: 'Other words' }, { shareId: 'day-7' });
    expect(again).toMatchObject({ id: last.id, journeyTitle: 'My streaks' });
    expect(await readCountsOf(mina.userId)).toMatchObject({ user: { journeys: 2, steps: 2 } });
  });

  it('a post that broke off is finished when it is shared again', async () => {
    const said = { shareId: 'day-7', tags: ['seven-days'], data: { days: 7 } };
    const { id } = await shareInto(STREAKS, said);
    await likeInApp((await createZiriritUser()).id, id);
    const ctx = { ...mina, db: breakAfterNextChange(mina.db) };
    await expect(deletePost(ctx, id)).rejects.toThrow('connection lost');
    expect(await readCountsOf(mina.userId)).toMatchObject({ journeys: [['My streaks', 0]] });

    const again = await shareInto(STREAKS, { shareId: 'day-7', kind: 'streak' });
    expect(again).toMatchObject({ id, kind: 'streak', tags: [], reactionsCount: 0 });
    expect(again).not.toHaveProperty('data');
    const stored = await readStored(`posts/${id}`);
    ['partnerTags', 'partnerData'].forEach((field) => expect(stored).not.toHaveProperty(field));
    expect(await readCountsOf(mina.userId)).toEqual(ONE_STREAK);
  });

  it('everything leaves no journey behind, and the next first share names it anew', async () => {
    await shareInto(STREAKS);
    await shareInto({ key: 'levels', title: 'My levels', category: 'career' });
    const empty = await shareInto({ key: 'words', title: 'My words' });
    await mina.call('DELETE', `/posts/${empty.id}`);
    await share(mina, { learningLanguage: 'ko' });

    expect(await mina.call('DELETE', '/me')).toEqual({ status: 204, body: null });
    expect(await readDocumentsWith([mina.userId])).toEqual({});

    const { id, journeyTitle } = await shareInto({ key: 'streaks', title: 'Other words' });
    expect(journeyTitle).toBe('Other words');
    expect(await readJourneyOf(id)).toMatchObject({ title: 'Other words', stepsCount: 1 });
  });

  it('everything while new shares come in leaves the counts right', async () => {
    await shareInto(STREAKS);

    const [deletion, ...shares] = await Promise.all([
      mina.call('DELETE', '/me'),
      ...Array.from({ length: 3 }, () =>
        mina.call('POST', '/posts', shareRequest({ journey: STREAKS })),
      ),
    ]);
    expect(deletion.status).toBe(204);
    shares.forEach(({ status }) => expect([200, 409]).toContain(status));
    const { user, journeys, posts } = await readCountsOf(mina.userId);
    // Either nothing is left, or only what was shared after the deletion.
    expect({ user, journeys }).toEqual(
      posts > 0
        ? { user: { journeys: 1, steps: posts }, journeys: [['My streaks', posts]] }
        : { user: undefined, journeys: [] },
    );
  });
});
