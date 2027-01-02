import type { PartnerPost } from '@base/shared-types';
import { beforeAll, describe, expect, it } from 'vitest';
import type { ProgressPost } from '../../../packages/shared-api-controllers/src/firestore/types.mts';
import { createLearner, createPost, createZiriritUser, getTestDb } from './support/emulator.mts';
import { createTestApp, share, signIn, type SignedInLearner } from './support/partnerApi.mts';
import { storeDocuments } from './support/storedDocuments.mts';

const app = createTestApp();

interface People {
  /** Who asks for the lists. */
  mina: SignedInLearner;
  jun: string;
  /** Blocked by Mina. */
  blocked: string;
  /** Blocked Mina. */
  blocker: string;
}

let people: People;
/** All that Mina may see, newest first. */
let visiblePosts: ProgressPost[];

const block = (blockerId: string, blockedId: string) =>
  storeDocuments({
    [`blocks/${blockerId}_${blockedId}`]: { blockerId, blockedId, createdAt: new Date() },
  });

const LANGUAGES = ['ko', 'pt-BR', undefined];
const KINDS = ['streak', 'level', undefined];
const TAG_LISTS = [['beginner'], ['30-day-challenge', 'beginner'], undefined];

// Everybody has shared with each kind, tag and language, in turns: nobody's posts are in one piece.
beforeAll(async () => {
  const mina = await signIn(app);
  people = {
    mina,
    jun: createLearner().learner.userId,
    blocked: createLearner().learner.userId,
    blocker: createLearner().learner.userId,
  };
  await block(mina.userId, people.blocked);
  await block(people.blocker, mina.userId);

  const authorIds = [mina.userId, people.jun, people.blocked, people.blocker];
  const posts = [0, 1].flatMap((round) =>
    KINDS.flatMap((partnerKind, index) => {
      const partnerTags = TAG_LISTS[(round + index) % TAG_LISTS.length];
      return LANGUAGES.flatMap((learningLanguage) =>
        authorIds.map((userId) => ({ userId, partnerKind, partnerTags, learningLanguage, round })),
      );
    }),
  );
  const stored: ProgressPost[] = [];

  for (const [index, { round, ...fields }] of posts.entries()) {
    const common = {
      ...fields,
      journeyId: `journey-of-${fields.userId}`,
      createdAt: new Date(Date.UTC(2026, 0, 1, 0, index)),
    };
    stored.push(await createPost({ ...common, id: `post-${index}` }));

    // What nobody may find, with the same kinds, tags and languages.
    if (round === 0) {
      await createPost({ ...common, id: `private-${index}`, isPrivate: true });
      await createPost({ ...common, id: `ziririt-${index}`, source: undefined });
      await createPost({ ...common, id: `other-app-${index}`, source: 'another-app' });
    }
  }

  const hiddenIds = [people.blocked, people.blocker];
  visiblePosts = stored.filter(({ userId }) => !hiddenIds.includes(userId)).reverse();
});

type Query = Record<string, string | number | undefined>;

const getPage = async (query: Query) => {
  const text = Object.entries(query)
    .filter(([, value]) => value !== undefined)
    .map(([name, value]) => `${name}=${encodeURIComponent(value!)}`)
    .join('&');
  const { status, body } = await people.mina.call('GET', `/posts?${text}`);
  expect(status).toBe(200);

  return {
    posts: body.posts as PartnerPost[],
    ids: body.posts.map(({ id }: PartnerPost) => id) as string[],
    nextCursor: body.nextCursor as string | null,
  };
};

const getAllPages = async (query: Query, cursor?: string): Promise<string[][]> => {
  const { ids, nextCursor } = await getPage({ ...query, cursor });
  return nextCursor ? [ids, ...(await getAllPages(query, nextCursor))] : [ids];
};

const toPages = (ids: string[], limit: number): string[][] =>
  ids.length <= limit ? [ids] : [ids.slice(0, limit), ...toPages(ids.slice(limit), limit)];

interface Mix {
  learningLanguage?: string;
  kind?: string;
  tag?: string;
  author?: 'mina' | 'jun';
}

describe('every mix of filters', () => {
  const mixes = LANGUAGES.flatMap((learningLanguage): Mix[] => [
    ...KINDS.flatMap((kind) =>
      (['mina', 'jun', undefined] as const).map((author) => ({ learningLanguage, kind, author })),
    ),
    ...['beginner', '30-day-challenge'].map((tag) => ({ learningLanguage, tag })),
  ]);

  it.each(mixes)(
    'language $learningLanguage, kind $kind, tag $tag, author $author',
    async ({ learningLanguage, kind, tag, author }) => {
      const authorId = author && { mina: people.mina.userId, jun: people.jun }[author];
      const wantedIds = visiblePosts
        .filter(
          (post) =>
            [undefined, post.learningLanguage].includes(learningLanguage) &&
            [undefined, post.partnerKind].includes(kind) &&
            [undefined, ...(post.partnerTags ?? [])].includes(tag) &&
            [undefined, post.userId].includes(authorId),
        )
        .map(({ id }) => id);
      const filters = { learningLanguage, kind, tag, author: authorId };

      expect(wantedIds.length).toBeGreaterThanOrEqual(2);
      for (const limit of [1, 3, 50]) {
        expect(await getAllPages({ ...filters, limit })).toEqual(toPages(wantedIds, limit));
      }
    },
  );
});

describe('the author', () => {
  it('can be the learner, as "me" or with their id', async () => {
    const { posts } = await getPage({ author: 'me', limit: 50 });

    expect(posts).toHaveLength(18);
    posts.forEach((post) =>
      expect(post).toMatchObject({ isMine: true, author: { userId: people.mina.userId } }),
    );
    expect(await getPage({ author: people.mina.userId, limit: 50 })).toMatchObject({ posts });
  });

  it.each(['blocked', 'blocker'] as const)('gives nothing when it is hidden: %s', async (name) => {
    const nothing = { posts: [], ids: [], nextCursor: null };

    expect(await getPage({ author: people[name] })).toEqual(nothing);
    expect(
      await getPage({ author: people[name], kind: 'streak', learningLanguage: 'ko', limit: 1 }),
    ).toEqual(nothing);
  });

  it('shows their posts again once the block is gone', async () => {
    const other = createLearner().learner.userId;
    await createPost({ userId: other, id: 'of-other', partnerKind: 'of-other' });
    await people.mina.call('PUT', `/blocks/${other}`);
    expect((await getPage({ author: other })).ids).toEqual([]);

    await people.mina.call('DELETE', `/blocks/${other}`);
    expect((await getPage({ author: other })).ids).toEqual(['of-other']);
    await getTestDb().doc('posts/of-other').delete();
  });

  it('gives nothing for somebody who shared nothing, or only in Ziririt', async () => {
    const person = await createZiriritUser();
    await createPost({ userId: person.id, source: undefined });

    for (const author of ['nobody', person.id, createLearner().learner.userId]) {
      expect(await getPage({ author })).toEqual({ posts: [], ids: [], nextCursor: null });
    }
  });
});

it('finds a language however it is written, also in a journey of the app’s own', async () => {
  const jun = await signIn(app);
  const posts = [
    await share(jun, { learningLanguage: 'zh-hant' }),
    await share(jun, {
      learningLanguage: 'ZH-Hant',
      kind: 'streak',
      tags: ['seven-days'],
      journey: { key: 'streaks', title: 'My streaks' },
    }),
  ];
  await share(jun, { learningLanguage: undefined, journey: { key: 'zh', title: 'Chinese' } });
  const wantedIds = posts.map(({ id }) => id).reverse();

  for (const learningLanguage of ['zh-Hant', 'zh-hant', 'ZH-HANT']) {
    expect((await getPage({ learningLanguage })).ids).toEqual(wantedIds);
  }
  expect((await getPage({ learningLanguage: 'zh' })).ids).toEqual([]);
  for (const filter of [{ kind: 'streak' }, { tag: 'seven-days' }]) {
    expect((await getPage({ learningLanguage: 'zh-hant', ...filter })).ids).toEqual([posts[1].id]);
  }
});

it('finds a tag wherever it is in the list, but no part of one and no kind', async () => {
  const jun = await signIn(app);
  const { id } = await share(jun, { tags: ['new-words', 'weekly-goal', 'reading'] });
  await share(jun, { tags: ['weekly-goal-2'], kind: 'weekly-goal' });

  for (const tag of ['new-words', 'weekly-goal', 'reading']) {
    expect((await getPage({ tag })).ids).toEqual([id]);
  }
  for (const tag of ['weekly', 'goal', 'weekly-goal-']) {
    expect((await getPage({ tag })).ids).toEqual([]);
  }
});

it.each([{ kind: 'unknown' }, { tag: 'unknown' }, { tag: 'unknown', learningLanguage: 'ko' }])(
  'gives nothing for %j, which nobody has used',
  async (filters) => {
    expect(await getPage(filters)).toEqual({ posts: [], ids: [], nextCursor: null });
  },
);

it('goes on at the same place when the filters change between two pages', async () => {
  const { ids, nextCursor } = await getPage({ author: 'me', kind: 'streak', limit: 3 });
  const lastIndex = visiblePosts.findIndex(({ id }) => id === ids[2]);
  const olderOfJun = visiblePosts
    .slice(lastIndex + 1)
    .filter(({ userId }) => userId === people.jun)
    .map(({ id }) => id);

  expect(olderOfJun.length).toBeGreaterThan(2);
  const page = await getPage({ author: people.jun, limit: 50, cursor: nextCursor! });
  expect(page.ids).toEqual(olderOfJun);
});

it.each([
  'learningLanguage=',
  'learningLanguage=Korean',
  'learningLanguage=xx',
  'learningLanguage=mul',
  'learningLanguage=ko&learningLanguage=pt-BR',
  'kind=',
  'kind=Streak',
  'kind=my_streak',
  'kind=my%20streak',
  `kind=${'a'.repeat(41)}`,
  'kind=streak&kind=level',
  'tag=',
  'tag=Beginner',
  'tag=30%20days',
  `tag=${'a'.repeat(41)}`,
  'tag=beginner&tag=30-day-challenge',
  'tags=beginner',
  'author=',
  'author=a%2Fb',
  'author=a.b',
  'author=__id__',
  `author=${'a'.repeat(129)}`,
  'author=me&author=me',
  'kind=streak&learningLanguage=ko&author=',
  'language=ko',
  'Kind=streak',
  'isPrivate=true',
  'source=another-app',
  'kind=streak&constructor=a',
  '__proto__=a',
])('refuses %s', async (query) => {
  expect(await people.mina.call('GET', `/posts?${query}`)).toEqual({
    status: 400,
    body: { error: { code: 'invalid-request', message: expect.any(String) } },
  });
});

it.each([
  'tag=beginner&kind=streak',
  'tag=beginner&author=me',
  'kind=streak&author=me&tag=beginner',
  'tag=beginner&learningLanguage=ko&kind=streak',
  'tag=beginner&learningLanguage=ko&author=somebody',
])('refuses %s and tells what a tag goes with', async (query) => {
  expect(await people.mina.call('GET', `/posts?${query}`)).toEqual({
    status: 400,
    body: {
      error: {
        code: 'invalid-request',
        message: 'tag goes together with learningLanguage, but not with kind or author',
      },
    },
  });
});
