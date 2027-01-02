import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMixedFeed, createZiriritClient, ZiriritError } from '../src/index.mts';
import type {
  MixedFeed,
  MixedFeedEntry,
  MixedFeedOptions,
  MixedFeedPlacement,
  OwnPage,
  PartnerPost,
  PartnerPostPage,
} from '../src/index.mts';
import { startStandInServer } from './standInServer.mts';

interface OwnPost {
  id: string;
  time: number;
}

const toPost = (id: string, time: number): PartnerPost => ({
  type: 'ziririt',
  id,
  author: { userId: `author-of-${id}`, displayName: 'Mina' },
  content: id,
  photoUrls: [],
  journeyTitle: 'Learning Korean',
  tags: [],
  isMilestone: false,
  createdAt: new Date(time).toISOString(),
  reactionsCount: 0,
  isReactedByMe: false,
  isMine: false,
});

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** A promise that the test settles itself. */
const createGate = <T,>() => {
  let open!: (value: T) => void;
  let fail!: (error: unknown) => void;
  const promise = new Promise<T>((resolve, reject) => {
    open = resolve;
    fail = reject;
  });
  return { promise, open, fail };
};

/** Own posts a1, a2... by time, paged with a cursor that is an object, as in Firestore. */
const pageOwn = (times: number[], size = 3) => {
  const posts = times.map((time, index): OwnPost => ({ id: `a${index + 1}`, time }));
  return vi.fn(async (cursor: { after: number } | null) => {
    const start = cursor?.after ?? 0;
    const end = start + size;
    return {
      items: posts.slice(start, end),
      nextCursor: end < posts.length ? { after: end } : undefined,
    };
  });
};

const pageZiririt = (times: number[], size = 3) => {
  const posts = times.map((time, index) => toPost(`z${index + 1}`, time));
  return vi.fn(async (cursor: string | null): Promise<PartnerPostPage> => {
    const end = Number(cursor ?? 0) + size;
    return {
      posts: posts.slice(end - size, end),
      nextCursor: end < posts.length ? String(end) : null,
    };
  });
};

const byTime: MixedFeedPlacement<OwnPost> = { type: 'time', getOwnTime: (item) => item.time };
const every = (ownPosts: number, startAfter?: number): MixedFeedPlacement<OwnPost> => ({
  type: 'every',
  ownPosts,
  startAfter,
});

const createFeed = (
  options: Partial<MixedFeedOptions<OwnPost, { after: number }>>,
): MixedFeed<OwnPost> =>
  createMixedFeed<OwnPost, { after: number }>({
    loadOwnPage: pageOwn([]),
    getOwnKey: (item) => item.id,
    placement: byTime,
    ziriritWaitMs: 30,
    ...options,
  });

const ids = (entries: readonly MixedFeedEntry<OwnPost>[]): string =>
  entries.map((entry) => (entry.type === 'own' ? entry.item.id : entry.post.id)).join(' ');

const loadAll = async (feed: MixedFeed<OwnPost>): Promise<string> => {
  for (let i = 0; feed.hasMore && i < 200; i += 1) await feed.loadMore();
  expect(feed.hasMore).toBe(false);
  return ids(feed.entries);
};

describe('placement', () => {
  it('by time puts the newest first, and your own first at the same time', async () => {
    const feed = createFeed({
      loadOwnPage: pageOwn([90, 70, 50, 30]),
      loadZiriritPage: pageZiririt([95, 70, 60, 20, 10]),
      pageSize: 4,
    });
    expect(feed.entries).toEqual([]);
    expect(ids(await feed.loadMore())).toBe('z1 a1 a2 z2');
    expect(ids(await feed.loadMore())).toBe('z1 a1 a2 z2 z3 a3 a4 z4');
    expect(feed.hasMore).toBe(true);
    expect(ids(await feed.loadMore())).toBe('z1 a1 a2 z2 z3 a3 a4 z4 z5');
    expect(feed.hasMore).toBe(false);
    expect(ids(await feed.loadMore())).toBe('z1 a1 a2 z2 z3 a3 a4 z4 z5');
  });

  it.each([
    [every(2), 'a1 a2 z1 a3 a4 z2 a5 z3 z4'],
    [every(2, 0), 'z1 a1 a2 z2 a3 a4 z3 a5 z4'],
    [every(3, 1), 'a1 z1 a2 a3 a4 z2 a5 z3 z4'],
    [every(2, 9), 'a1 a2 a3 a4 a5 z1 z2 z3 z4'],
  ])('every few own posts: %j', async (placement, expected) => {
    for (const pageSize of [1, 2, 3, 20]) {
      const loadOwnPage = pageOwn([5, 4, 3, 2, 1]);
      const loadZiriritPage = pageZiririt([4, 3, 2, 1]);
      const feed = createFeed({ loadOwnPage, loadZiriritPage, placement, pageSize });
      expect(await loadAll(feed)).toBe(expected);
    }
  });

  it('asks a function of the app', async () => {
    const choices: unknown[] = [];
    const feed = createFeed({
      loadOwnPage: pageOwn([4, 3, 2]),
      loadZiriritPage: pageZiririt([9, 8]),
      placement: ({ item, post, ownCount, ziriritCount, previous }) => {
        choices.push([item.id, post.id, ownCount, ziriritCount, previous?.key ?? null]);
        return previous?.type === 'own' ? 'ziririt' : 'own';
      },
    });
    expect(await loadAll(feed)).toBe('a1 z1 a2 z2 a3');
    expect(choices).toEqual([
      ['a1', 'z1', 0, 0, null],
      ['a2', 'z1', 1, 0, 'own:a1'],
      ['a2', 'z2', 1, 1, 'ziririt:z1'],
      ['a3', 'z2', 2, 1, 'own:a2'],
    ]);
  });

  it.each([
    [byTime, 'z1 a1 a2'],
    [every(2), 'a1 a2 z1'],
    [every(1), 'a1 z1 a2 z2'],
  ])('can end with the own posts: %j', async (placement, expected) => {
    for (const pageSize of [1, 2, 20]) {
      const loadOwnPage = pageOwn([5, 4]);
      const loadZiriritPage = pageZiririt([9, 2, 1]);
      const options = { loadOwnPage, loadZiriritPage, placement, pageSize };
      expect(await loadAll(createFeed({ ...options, afterOwnEnds: 'nothing' }))).toBe(expected);
    }
  });

  it('mixes a list that was loaded and shuffled before, and keeps its order', async () => {
    const loadOwnPage = async () => ({
      items: ['a4', 'a1', 'a5', 'a2', 'a3', 'a7', 'a6'].map((id) => ({ id, time: 0 })),
      nextCursor: null,
    });
    const options = { loadOwnPage, placement: every(3), afterOwnEnds: 'nothing' as const };
    const expected = {
      many: 'a4 a1 a5 z1 a2 a3 a7 z2 a6',
      one: 'a4 a1 a5 z1 a2 a3 a7 a6',
      none: 'a4 a1 a5 a2 a3 a7 a6',
    };

    const many = createFeed({ ...options, loadZiriritPage: pageZiririt([5, 4, 3, 2, 1], 1) });
    expect(await loadAll(many)).toBe(expected.many);
    const one = createFeed({ ...options, loadZiriritPage: pageZiririt([5]) });
    expect(await loadAll(one)).toBe(expected.one);
    const none = createFeed({ ...options, loadZiriritPage: pageZiririt([]) });
    expect(await loadAll(none)).toBe(expected.none);
  });

  it.each([undefined, null])('shows only own posts with Ziririt switched off', async (off) => {
    for (const placement of [byTime, every(1, 0), () => 'ziririt' as const]) {
      const feed = createFeed({ loadOwnPage: pageOwn([3, 2, 1]), loadZiriritPage: off, placement });
      expect(await loadAll(feed)).toBe('a1 a2 a3');
    }
  });

  it('shows Ziririt when there are no own posts', async () => {
    for (const placement of [byTime, every(5)]) {
      const feed = createFeed({ loadZiriritPage: pageZiririt([3, 2, 1]), placement });
      expect(await loadAll(feed)).toBe('z1 z2 z3');
    }
  });

  it.each([
    { pageSize: 0 },
    { pageSize: 1.5 },
    { placement: every(0) },
    { placement: every(2, -1) },
    { ziriritWaitMs: NaN },
  ])('refuses %j', (options) => {
    expect(() => createFeed(options)).toThrow(ZiriritError);
  });
});

describe('loading', () => {
  it('loads both sides at the same time', async () => {
    const own = createGate<{ items: OwnPost[]; nextCursor: null }>();
    const loadOwnPage = vi.fn(() => own.promise);
    const loadZiriritPage = pageZiririt([1]);
    const load = createFeed({ loadOwnPage, loadZiriritPage }).loadMore();

    expect(loadOwnPage).toHaveBeenCalledOnce();
    expect(loadZiriritPage).toHaveBeenCalledOnce();
    own.open({ items: [], nextCursor: null });
    expect(ids(await load)).toBe('z1');
  });

  it('shares one load between calls at the same time', async () => {
    const loadOwnPage = pageOwn([9, 8, 7, 6, 5, 4]);
    const feed = createFeed({ loadOwnPage, pageSize: 3 });
    const results = await Promise.all([feed.loadMore(), feed.loadMore(), feed.loadMore()]);
    expect(results.map(ids)).toEqual(['a1 a2 a3', 'a1 a2 a3', 'a1 a2 a3']);
    expect(loadOwnPage).toHaveBeenCalledOnce();
  });

  it('gives each cursor back as it was', async () => {
    const loadOwnPage = pageOwn([9, 8, 7, 6], 2);
    const loadZiriritPage = pageZiririt([5, 4, 3], 2);
    await loadAll(createFeed({ loadOwnPage, loadZiriritPage }));
    expect(loadOwnPage.mock.calls).toEqual([[null], [{ after: 2 }]]);
    expect(loadZiriritPage.mock.calls).toEqual([[null], ['2']]);
  });

  it('shows a post once when pages overlap, and goes past empty pages', async () => {
    const pages = [['a1', 'a2'], [], ['a2', 'a3', 'a3']];
    const feed = createFeed({
      loadOwnPage: async (cursor) => {
        const page = cursor?.after ?? 0;
        const items = pages[page]!.map((id) => ({ id, time: 1 }));
        return { items, nextCursor: page < 2 ? { after: page + 1 } : null };
      },
    });
    expect(await loadAll(feed)).toBe('a1 a2 a3');
    expect(feed.entries.map((entry) => entry.key)).toEqual(['own:a1', 'own:a2', 'own:a3']);
  });

  it('keeps the keys apart when both sides use the same id', async () => {
    const feed = createFeed({
      loadOwnPage: async () => ({ items: [{ id: 'same', time: 2 }], nextCursor: null }),
      loadZiriritPage: async () => ({ posts: [toPost('same', 1)], nextCursor: null }),
    });
    const entries = await feed.loadMore();
    expect(entries.map((entry) => entry.key)).toEqual(['own:same', 'ziririt:same']);
  });

  it('rejects when an own page fails, and loses nothing', async () => {
    const pages = pageOwn([90, 70, 50, 30, 10], 2);
    let failures = 2;
    const loadOwnPage = vi.fn(async (cursor: { after: number } | null) => {
      if (cursor?.after === 2 && failures-- > 0) throw new Error('offline');
      return pages(cursor);
    });
    const loadZiriritPage = pageZiririt([80, 60, 40, 20]);
    const feed = createFeed({ loadOwnPage, loadZiriritPage });

    await expect(feed.loadMore()).rejects.toThrow('offline');
    await expect(feed.loadMore()).rejects.toThrow('offline');
    expect(feed.hasMore).toBe(true);
    expect(ids(await feed.loadMore())).toBe('a1 z1 a2 z2 a3 z3 a4 z4 a5');
  });

  it('rejects when the own list fails even if Ziririt is to come first', async () => {
    const loadOwnPage = async () => Promise.reject(new Error('offline'));
    const loadZiriritPage = () => new Promise<never>(() => {});
    const feed = createFeed({ loadOwnPage, loadZiriritPage, placement: every(2, 0) });
    await expect(feed.loadMore()).rejects.toThrow('offline');
  });
});

describe('reset', () => {
  it('starts over', async () => {
    const feed = createFeed({ loadOwnPage: pageOwn([3, 1]), loadZiriritPage: pageZiririt([2]) });
    expect(await loadAll(feed)).toBe('a1 z1 a2');
    feed.reset();
    expect(feed.entries).toEqual([]);
    expect(feed.hasMore).toBe(true);
    expect(await loadAll(feed)).toBe('a1 z1 a2');
  });

  it.each(['answer', 'failure'])('drops the %s of a load from before', async (outcome) => {
    const old = createGate<{ items: OwnPost[]; nextCursor: null }>();
    const pages = pageOwn([3]);
    const loadOwnPage = vi
      .fn<(cursor: { after: number } | null) => Promise<OwnPage<OwnPost, { after: number }>>>(pages)
      .mockReturnValueOnce(old.promise);
    const feed = createFeed({ loadOwnPage });

    const oldLoad = feed.loadMore();
    feed.reset();
    const newLoad = feed.loadMore();
    if (outcome === 'answer') old.open({ items: [{ id: 'old', time: 1 }], nextCursor: null });
    else old.fail(new Error('offline'));

    expect(ids(await newLoad)).toBe('a1');
    expect(ids(await oldLoad)).toBe('a1');
    expect(ids(feed.entries)).toBe('a1');
  });

  it('does not report or continue a Ziririt load from before', async () => {
    const old = createGate<PartnerPostPage>();
    const onZiriritError = vi.fn();
    const loadZiriritPage = vi.fn(pageZiririt([2])).mockReturnValueOnce(old.promise);
    const feed = createFeed({ loadOwnPage: pageOwn([3]), loadZiriritPage, onZiriritError });
    const oldLoad = feed.loadMore();
    feed.reset();
    old.fail(new Error('down'));
    await oldLoad;
    expect(feed.entries).toEqual([]);
    expect(await loadAll(feed)).toBe('a1 z1');
    expect(onZiriritError).not.toHaveBeenCalled();
  });
});

describe('remove and replace', () => {
  const isBy = (userId: string) => (entry: MixedFeedEntry<OwnPost>) =>
    entry.type === 'ziririt' && entry.post.author.userId === userId;

  it('takes out what is shown, what waits and what is loaded later', async () => {
    const loadZiriritPage = async (cursor: string | null): Promise<PartnerPostPage> => {
      const times = cursor ? [20, 10] : [85, 80, 60];
      const posts = times.map((time) => ({
        ...toPost(`z${time}`, time),
        author: { userId: time === 80 ? 'kind' : 'rude', displayName: '' },
      }));
      return { posts, nextCursor: cursor ? null : 'next' };
    };
    const feed = createFeed({ loadOwnPage: pageOwn([90, 70, 50]), loadZiriritPage, pageSize: 3 });
    const before = await feed.loadMore();
    expect(ids(before)).toBe('a1 z85 z80');
    expect(ids(feed.remove(isBy('rude')))).toBe('a1 z80');
    expect(ids(before)).toBe('a1 z85 z80');
    expect(await loadAll(feed)).toBe('a1 z80 a2 a3');
    feed.reset();
    expect(await loadAll(feed)).toBe('a1 z85 z80 a2 z60 a3 z20 z10');
  });

  it('takes out a post while its page is loading', async () => {
    const page = createGate<PartnerPostPage>();
    const feed = createFeed({ loadZiriritPage: () => page.promise });
    const load = feed.loadMore();
    feed.remove((entry) => entry.key === 'ziririt:z1');
    page.open({ posts: [toPost('z1', 2), toPost('z2', 1)], nextCursor: null });
    expect(ids(await load)).toBe('z2');
  });

  it('keeps a changed entry through later pages', async () => {
    const feed = createFeed({ loadZiriritPage: pageZiririt([3, 2, 1]), pageSize: 1 });
    const [entry] = await feed.loadMore();
    if (entry?.type !== 'ziririt') return expect.fail('The first entry is a Ziririt post');

    feed.replace({ ...entry, post: { ...entry.post, isReactedByMe: true } });
    await loadAll(feed);
    expect(ids(feed.entries)).toBe('z1 z2 z3');
    expect(feed.entries[0]).toMatchObject({ key: entry.key, post: { isReactedByMe: true } });
  });
});

describe('when Ziririt has trouble', () => {
  const own = [90, 80, 70, 60, 50, 40];
  const down = new ZiriritError('server-error', 'Down', 500);

  it.each([byTime, every(2), every(2, 0), () => 'ziririt' as const])(
    'shows the own posts and reports once: %o',
    async (placement) => {
      const onZiriritError = vi.fn();
      const loadZiriritPage = vi.fn(async () => Promise.reject(down));
      const options = { loadOwnPage: pageOwn(own), loadZiriritPage, onZiriritError, placement };
      const feed = createFeed({ ...options, pageSize: 2 });
      for (let i = 0; i < 5; i += 1) {
        await feed.loadMore();
        await wait(0);
      }

      expect(ids(feed.entries)).toBe('a1 a2 a3 a4 a5 a6');
      expect(onZiriritError.mock.calls.map(([error]) => error)).toEqual([down]);
      // It asks once for each page, so that Ziririt can come back.
      expect(loadZiriritPage).toHaveBeenCalledTimes(5);
      expect(feed.hasMore).toBe(true);
    },
  );

  it('ends with the own posts if it was told to, also while Ziririt is down', async () => {
    for (const placement of [byTime, every(2), every(3)]) {
      const loadZiriritPage = async () => Promise.reject(down);
      const options = { loadOwnPage: pageOwn(own), loadZiriritPage, placement };
      const feed = createFeed({ ...options, afterOwnEnds: 'nothing', pageSize: 2 });
      expect(await loadAll(feed)).toBe('a1 a2 a3 a4 a5 a6');
    }
  });

  it('holds the own posts back only once, and not for long', async () => {
    const onZiriritError = vi.fn();
    const loadZiriritPage = vi.fn(() => new Promise<never>(() => {}));
    const options = { loadOwnPage: pageOwn(own), loadZiriritPage, onZiriritError, pageSize: 2 };
    const feed = createFeed({ ...options, ziriritWaitMs: 200 });

    const start = Date.now();
    expect(ids(await feed.loadMore())).toBe('a1 a2');
    const firstPage = Date.now() - start;
    expect(firstPage).toBeGreaterThanOrEqual(190);
    expect(firstPage).toBeLessThan(400);

    await feed.loadMore();
    expect(ids(await feed.loadMore())).toBe('a1 a2 a3 a4 a5 a6');
    expect(Date.now() - start - firstPage).toBeLessThan(100);
    expect(onZiriritError).toHaveBeenCalledOnce();
    expect(onZiriritError.mock.calls[0]?.[0]).toMatchObject({ code: 'timeout' });
    expect(loadZiriritPage).toHaveBeenCalledOnce();
  });

  it('by time, goes on after it with what is older than the posts shown', async () => {
    const pages = pageZiririt([95, 85, 75, 65, 55, 45], 2);
    const onZiriritError = vi.fn();
    const loadZiriritPage = vi.fn(pages).mockRejectedValueOnce(down);
    const options = { loadOwnPage: pageOwn(own), loadZiriritPage, onZiriritError, pageSize: 2 };
    const feed = createFeed(options);
    expect(ids(await feed.loadMore())).toBe('a1 a2');
    expect(onZiriritError).toHaveBeenCalledOnce();

    // Ziririt is back while page 2 loads. 95, 85 and 75 have no place any more.
    expect(ids(await feed.loadMore())).toBe('a1 a2 a3 z4');
    expect(await loadAll(feed)).toBe('a1 a2 a3 z4 a4 z5 a5 z6 a6');
    expect(onZiriritError).toHaveBeenCalledOnce();
  });

  it('every few posts, loses nothing and reports the next failure again', async () => {
    const pages = pageZiririt([5, 4, 3], 1);
    const onZiriritError = vi.fn();
    const loadZiriritPage = vi
      .fn(pages)
      .mockRejectedValueOnce(down)
      .mockImplementationOnce(pages)
      .mockRejectedValueOnce(down);
    const options = { loadOwnPage: pageOwn(own), loadZiriritPage, onZiriritError };
    const feed = createFeed({ ...options, placement: every(1), pageSize: 2 });
    const order = await loadAll(feed);
    expect(order.match(/a\d/g)).toEqual(['a1', 'a2', 'a3', 'a4', 'a5', 'a6']);
    expect(order.match(/z\d/g)).toEqual(['z1', 'z2', 'z3']);
    expect(onZiriritError).toHaveBeenCalledTimes(2);
  });

  it('uses a late answer on the next page', async () => {
    const late = createGate<PartnerPostPage>();
    const options = { loadOwnPage: pageOwn(own), loadZiriritPage: () => late.promise };
    const feed = createFeed({ ...options, placement: every(2), pageSize: 3 });
    expect(ids(await feed.loadMore())).toBe('a1 a2 a3');
    late.open({ posts: [toPost('z1', 1)], nextCursor: null });
    await wait(0);
    expect(await loadAll(feed)).toBe('a1 a2 a3 a4 z1 a5 a6');
  });

  it('waits for a slow Ziririt when no own post is held back', async () => {
    const loadZiriritPage = async () => {
      await wait(80);
      return { posts: [toPost('z1', 1)], nextCursor: null };
    };
    const feed = createFeed({ loadZiriritPage });
    expect(ids(await feed.loadMore())).toBe('z1');
  });

  it('goes on when loadZiriritPage throws or gives nonsense', async () => {
    const loaders = [
      () => {
        throw new Error('bug');
      },
      async () => ({}) as PartnerPostPage,
    ];
    for (const loadZiriritPage of loaders) {
      const onZiriritError = vi.fn();
      const feed = createFeed({ loadOwnPage: pageOwn([1]), loadZiriritPage, onZiriritError });
      expect(ids(await feed.loadMore())).toBe('a1');
      expect(onZiriritError).toHaveBeenCalledOnce();
    }
  });
});

describe('with the client and a real server', () => {
  let stop = async (): Promise<void> => {};
  afterEach(() => stop());

  const createServerFeed = async (getToken: () => Promise<string | null>) => {
    const server = await startStandInServer();
    stop = server.stop;
    const client = createZiriritClient({ baseUrl: server.baseUrl, getToken });
    const onZiriritError = vi.fn();
    const feed = createFeed({
      loadOwnPage: pageOwn([3, 1]),
      loadZiriritPage: (cursor) => client.listPosts({ cursor, kind: 'streak' }),
      onZiriritError,
      pageSize: 2,
      ziriritWaitMs: 1000,
    });
    return { server, feed, onZiriritError };
  };

  it('loads page after page', async () => {
    const { server, feed } = await createServerFeed(async () => 'token');
    server.answer(200, { posts: [toPost('z1', 2)], nextCursor: 'c/1' });
    server.answer(200, { posts: [toPost('z2', 0)], nextCursor: null });
    expect(await loadAll(feed)).toBe('a1 z1 a2 z2');
    expect(server.requests.map(({ url }) => url)).toEqual([
      '/api/partner/v1/posts?kind=streak',
      '/api/partner/v1/posts?cursor=c%2F1&kind=streak',
    ]);
  });

  it('shows the own posts to someone who is signed out', async () => {
    const { server, feed, onZiriritError } = await createServerFeed(async () => null);
    expect(ids(await feed.loadMore())).toBe('a1 a2');
    expect(onZiriritError.mock.calls[0]?.[0]).toMatchObject({ code: 'not-signed-in' });
    expect(server.requests).toEqual([]);
  });

  it('shows the own posts to a guest', async () => {
    const { server, feed, onZiriritError } = await createServerFeed(async () => 'token');
    server.answer(403, { error: { code: 'account-required', message: 'Guest' } });
    expect(ids(await feed.loadMore())).toBe('a1 a2');
    expect(onZiriritError.mock.calls[0]?.[0]).toMatchObject({ code: 'account-required' });
  });
});

describe('against a plain merge', () => {
  /** The same numbers for the same seed, so that a failure can be repeated. */
  const createRandom = (seed: number) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const mergePlainly = (own: number[], ziririt: number[], n: number, start: number): string => {
    const result: string[] = [];
    let z = 0;
    const takeZiririt = () => z < ziririt.length && result.push(`z${(z += 1)}`);
    own.forEach((time, index) => {
      if (n === 0) while (ziririt[z]! > time) takeZiririt();
      else if (index >= start && (index - start) % n === 0) takeZiririt();
      result.push(`a${index + 1}`);
    });
    if (n > 0 && own.length >= start && (own.length - start) % n === 0) takeZiririt();
    while (takeZiririt());
    return result.join(' ');
  };

  it.each(Array.from({ length: 300 }, (_, seed) => seed))('seed %i', async (seed) => {
    const random = createRandom(seed);
    const upTo = (max: number) => Math.floor(random() * (max + 1));
    const createTimes = () =>
      Array.from({ length: upTo(25) }, () => upTo(30)).sort((a, b) => b - a);

    const ownTimes = createTimes();
    const ziriritTimes = createTimes();
    const n = upTo(4);
    const start = upTo(5);
    const ownPages = pageOwn(ownTimes, 1 + upTo(6));
    const ziriritPages = pageZiririt(ziriritTimes, 1 + upTo(6));
    const isZiriritFlaky = seed % 3 === 0;

    const feed = createFeed({
      loadOwnPage: async (cursor) => {
        if (random() < 0.5) await wait(upTo(2));
        if (random() < 0.2) throw new Error('offline');
        return ownPages(cursor);
      },
      loadZiriritPage: async (cursor) => {
        if (random() < 0.5) await wait(upTo(2));
        if (isZiriritFlaky && random() < 0.4) throw new Error('down');
        return ziriritPages(cursor);
      },
      placement: n === 0 ? byTime : every(n, start),
      pageSize: 1 + upTo(7),
      ziriritWaitMs: 10_000,
    });

    let shown = '';
    for (let i = 0; feed.hasMore && i < 500; i += 1) {
      await Promise.all([feed.loadMore(), feed.loadMore()]).catch(() => {});
      // What is on the screen never moves.
      expect(ids(feed.entries).startsWith(shown)).toBe(true);
      shown = ids(feed.entries);
    }
    expect(feed.hasMore).toBe(false);

    if (!isZiriritFlaky) {
      expect(shown).toBe(mergePlainly(ownTimes, ziriritTimes, n, start));
      return;
    }

    const shownIds = shown.split(' ').filter(Boolean);
    const allIds = (letter: string, times: number[]) => times.map((_, i) => `${letter}${i + 1}`);
    const shownZiririt = shownIds.filter((id) => id.startsWith('z'));
    expect(shownIds.filter((id) => id.startsWith('a'))).toEqual(allIds('a', ownTimes));
    if (n > 0) {
      expect(shownZiririt).toEqual(allIds('z', ziriritTimes));
    } else {
      // Some posts can be too late for their place, but the order always holds.
      const times = feed.entries.map((entry) =>
        entry.type === 'own' ? entry.item.time : Date.parse(entry.post.createdAt),
      );
      expect(times).toEqual([...times].sort((a, b) => b - a));
      expect(new Set(shownZiririt).size).toBe(shownZiririt.length);
    }
  });
});
