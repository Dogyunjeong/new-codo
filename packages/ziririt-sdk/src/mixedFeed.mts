import type {
  MixedFeed,
  MixedFeedEntry,
  MixedFeedOptions,
  OwnEntry,
  ZiriritEntry,
} from './mixedFeed.types.mts';
import { MAX_TIMEOUT_MS } from './timeout.mts';
import { ZiriritError } from './ZiriritError.mts';

const DEFAULT_PAGE_SIZE = 20;
const DEFAULT_ZIRIRIT_WAIT_MS = 1000;

/** One side: what is loaded but not placed yet, and where its next page starts. */
interface Side<Entry, Cursor> {
  waiting: Entry[];
  cursor: Cursor | null;
  isDone: boolean;
  /** Never rejects: a failure is kept in `failure` until the next `loadMore`. */
  loading: Promise<void> | null;
  failure: { error: unknown } | null;
}

/** Everything since the last reset. A load that outlives a reset only changes the old one. */
interface FeedState<T, Cursor> {
  entries: readonly MixedFeedEntry<T>[];
  /** Placed, but not shown yet. Kept when an own page fails, so that nothing is lost. */
  placed: MixedFeedEntry<T>[];
  previous: MixedFeedEntry<T> | null;
  own: Side<OwnEntry<T>, Cursor>;
  ziririt: Side<ZiriritEntry, string>;
  seenKeys: Set<string>;
  removals: ((entry: MixedFeedEntry<T>) => boolean)[];
  ownCount: number;
  ziriritCount: number;
  /** The own count at which the place for a Ziririt post was last used or given up. */
  lastSlot: number | null;
  /** The time of the last own post that was placed without knowing Ziririt's next one. */
  missedUntil: number | null;
  isZiriritFailing: boolean;
  loadingMore: Promise<readonly MixedFeedEntry<T>[]> | null;
}

type Step = 'own' | 'ziririt' | 'both' | 'need-own' | 'need-ziririt' | 'end';

const createSide = <Entry, Cursor>(isDone: boolean): Side<Entry, Cursor> => ({
  waiting: [],
  cursor: null,
  isDone,
  loading: null,
  failure: null,
});

/** Your own list with Ziririt posts in between. Ziririt never keeps your own posts away. */
export const createMixedFeed = <T, Cursor = unknown>(
  options: MixedFeedOptions<T, Cursor>,
): MixedFeed<T> => {
  const {
    getOwnKey,
    loadZiriritPage,
    placement,
    pageSize = DEFAULT_PAGE_SIZE,
    afterOwnEnds = 'ziririt',
    ziriritWaitMs = DEFAULT_ZIRIRIT_WAIT_MS,
  } = options;
  const slots =
    typeof placement === 'object' && placement.type === 'every'
      ? { every: placement.ownPosts, startAfter: placement.startAfter ?? placement.ownPosts }
      : null;

  checkWholeNumber('pageSize', pageSize, 1);
  if (slots) {
    checkWholeNumber('ownPosts', slots.every, 1);
    checkWholeNumber('startAfter', slots.startAfter, 0);
  }
  if (!(ziriritWaitMs >= 0)) {
    throw new ZiriritError('invalid-request', 'ziriritWaitMs must be 0 or more');
  }

  const createState = (): FeedState<T, Cursor> => ({
    entries: [],
    placed: [],
    previous: null,
    own: createSide(false),
    ziririt: createSide(!loadZiriritPage),
    seenKeys: new Set(),
    removals: [],
    ownCount: 0,
    ziriritCount: 0,
    lastSlot: null,
    missedUntil: null,
    isZiriritFailing: false,
    loadingMore: null,
  });

  let state = createState();

  const isSlotOpen = ({ ownCount, lastSlot }: FeedState<T, Cursor>): boolean =>
    slots !== null &&
    ownCount >= slots.startAfter &&
    (ownCount - slots.startAfter) % slots.every === 0 &&
    lastSlot !== ownCount;

  /** What comes next. 'both' means that the placement has to choose. */
  const findStep = (feed: FeedState<T, Cursor>): Step => {
    const hasOwn = feed.own.waiting.length > 0;
    const hasZiririt = feed.ziririt.waiting.length > 0;
    const canHaveZiririt = hasZiririt || !feed.ziririt.isDone;
    const ziriritStep = hasZiririt ? 'ziririt' : 'need-ziririt';
    const ownStep = hasOwn ? 'own' : 'need-own';

    if (isSlotOpen(feed) && canHaveZiririt) return ziriritStep;
    if (!hasOwn && feed.own.isDone) {
      return canHaveZiririt && afterOwnEnds === 'ziririt' ? ziriritStep : 'end';
    }
    if (slots || !hasOwn || !canHaveZiririt) return ownStep;
    return hasZiririt ? 'both' : 'need-ziririt';
  };

  const choose = (feed: FeedState<T, Cursor>): 'own' | 'ziririt' => {
    const { item } = feed.own.waiting[0]!;
    const { post } = feed.ziririt.waiting[0]!;

    if (typeof placement === 'function') {
      const { ownCount, ziriritCount, previous } = feed;
      return placement({ item, post, ownCount, ziriritCount, previous });
    }
    return placement.type === 'time' && toMs(post.createdAt) > toMs(placement.getOwnTime(item))
      ? 'ziririt'
      : 'own';
  };

  const place = (feed: FeedState<T, Cursor>, side: 'own' | 'ziririt'): void => {
    if (side === 'ziririt') {
      if (isSlotOpen(feed)) feed.lastSlot = feed.ownCount;
      feed.ziriritCount += 1;
    } else {
      feed.ownCount += 1;
    }
    const entry = feed[side].waiting.shift()!;
    feed.placed.push(entry);
    feed.previous = entry;
  };

  /** Goes on without Ziririt at this place. */
  const passOverZiririt = (feed: FeedState<T, Cursor>): void => {
    if (isSlotOpen(feed)) {
      feed.lastSlot = feed.ownCount;
      return;
    }
    const next = feed.own.waiting[0]!;
    if (typeof placement === 'object' && placement.type === 'time') {
      const time = toMs(placement.getOwnTime(next.item));
      if (!Number.isNaN(time)) feed.missedUntil = time;
    }
    place(feed, 'own');
  };

  /** By time, a post that is newer than what was placed without it has no place any more. */
  const dropMissedPosts = ({ missedUntil, ziririt }: FeedState<T, Cursor>): void => {
    if (missedUntil === null) return;
    while (ziririt.waiting[0] && toMs(ziririt.waiting[0].post.createdAt) > missedUntil) {
      ziririt.waiting.shift();
    }
  };

  const reportZiririt = (feed: FeedState<T, Cursor>, error: unknown): void => {
    if (feed !== state || feed.isZiriritFailing) return;
    feed.isZiriritFailing = true;
    // Apart from the load, so that an error thrown in there cannot stop the own posts.
    void Promise.resolve(error).then(options.onZiriritError);
  };

  const keepNew = <Entry extends MixedFeedEntry<T>>(
    feed: FeedState<T, Cursor>,
    entries: Entry[],
  ): Entry[] =>
    entries.filter((entry) => {
      if (feed.seenKeys.has(entry.key)) return false;
      feed.seenKeys.add(entry.key);
      return !feed.removals.some((isRemoved) => isRemoved(entry));
    });

  const loadOwn = async (feed: FeedState<T, Cursor>): Promise<void> => {
    const { own } = feed;
    try {
      const { items, nextCursor } = await options.loadOwnPage(own.cursor);
      const entries = items.map(
        (item): OwnEntry<T> => ({ type: 'own', key: `own:${getOwnKey(item)}`, item }),
      );
      own.waiting.push(...keepNew(feed, entries));
      own.cursor = nextCursor ?? null;
      own.isDone = own.cursor === null;
    } catch (error) {
      own.failure = { error };
    }
    own.loading = null;
  };

  const loadZiririt = async (feed: FeedState<T, Cursor>): Promise<void> => {
    const { ziririt } = feed;
    try {
      const { posts, nextCursor } = await loadZiriritPage!(ziririt.cursor);
      const entries = posts.map(
        (post): ZiriritEntry => ({ type: 'ziririt', key: `ziririt:${post.id}`, post }),
      );
      ziririt.waiting.push(...keepNew(feed, entries));
      ziririt.cursor = nextCursor ?? null;
      ziririt.isDone = ziririt.cursor === null;
      feed.isZiriritFailing = false;
    } catch (error) {
      ziririt.failure = { error };
      reportZiririt(feed, error);
    }
    ziririt.loading = null;
  };

  /** Starts whatever has run out, both at the same time. */
  const startLoads = (feed: FeedState<T, Cursor>): void => {
    const { own, ziririt } = feed;
    if (needsLoad(own)) own.loading = loadOwn(feed);
    // Not when the list ends with the own posts: nobody would see them.
    const isOver = findStep(feed) === 'end';
    if (needsLoad(ziririt) && !isOver) ziririt.loading = loadZiririt(feed);
  };

  const fillPage = async (feed: FeedState<T, Cursor>): Promise<void> => {
    const { own, ziririt, placed } = feed;
    const startedAt = Date.now();
    own.failure = null;
    ziririt.failure = null;

    // A reset while waiting ends this: nobody needs the rest of it.
    while (feed === state && placed.length < pageSize) {
      dropMissedPosts(feed);
      startLoads(feed);

      const step = findStep(feed);
      if (step === 'end') return;

      if (step === 'both') {
        place(feed, choose(feed));
      } else if (step === 'own' || step === 'ziririt') {
        place(feed, step);
      } else if (step === 'need-own') {
        await own.loading;
        throwFailure(own);
      } else {
        const isOwnOver = own.isDone && own.waiting.length === 0;

        if (ziririt.loading) {
          if (isOwnOver && placed.length === 0) {
            // No own post is held back any more, so this may take as long as it takes.
            await ziririt.loading;
            continue;
          }
          // Looked up each time, because Ziririt can come back in the middle of a page.
          const maxWaitMs = feed.isZiriritFailing ? 0 : ziriritWaitMs;
          const waitMs = startedAt + maxWaitMs - Date.now();
          if (waitMs > 0 || own.loading) {
            await waitForZiririt(ziririt.loading, own.loading, waitMs);
            // An answer or a failure came, and the next round deals with it.
            if (!ziririt.loading) continue;
          }
          reportZiririt(
            feed,
            new ZiriritError('timeout', `Ziririt did not answer in ${ziriritWaitMs} ms`),
          );
        }

        if (isOwnOver && !isSlotOpen(feed)) return;
        // While Ziririt failed or is slow, the own page decides what is next.
        if (own.waiting.length === 0) throwFailure(own);
        passOverZiririt(feed);
      }
    }
  };

  const loadPage = async (feed: FeedState<T, Cursor>): Promise<readonly MixedFeedEntry<T>[]> => {
    try {
      await fillPage(feed);
      feed.entries = [...feed.entries, ...feed.placed.splice(0)];
    } catch (error) {
      if (feed === state) throw error;
    } finally {
      feed.loadingMore = null;
    }
    // After a reset, the one who waited gets what the new load gives.
    return state.loadingMore ?? state.entries;
  };

  return {
    get entries() {
      return state.entries;
    },

    get hasMore() {
      return state.placed.length > 0 || findStep(state) !== 'end';
    },

    loadMore: () => (state.loadingMore ??= loadPage(state)),

    reset: () => {
      state = createState();
    },

    remove: (predicate) => {
      const isKept = (entry: MixedFeedEntry<T>): boolean => !predicate(entry);
      state.removals.push(predicate);
      state.entries = state.entries.filter(isKept);
      state.placed.splice(0, Infinity, ...state.placed.filter(isKept));
      state.own.waiting = state.own.waiting.filter(isKept);
      state.ziririt.waiting = state.ziririt.waiting.filter(isKept);
      return state.entries;
    },

    replace: (changed) => {
      const swap = <Entry extends MixedFeedEntry<T>>(entry: Entry): Entry =>
        entry.key === changed.key ? (changed as Entry) : entry;
      state.entries = state.entries.map(swap);
      state.placed.splice(0, Infinity, ...state.placed.map(swap));
      state.own.waiting = state.own.waiting.map(swap);
      state.ziririt.waiting = state.ziririt.waiting.map(swap);
      return state.entries;
    },
  };
};

const needsLoad = ({ waiting, isDone, loading, failure }: Side<unknown, unknown>): boolean =>
  waiting.length === 0 && !isDone && !loading && !failure;

const throwFailure = ({ failure }: Side<unknown, unknown>): void => {
  if (failure) throw failure.error;
};

/** Until Ziririt answers, or until the time is up and the own page is there. */
const waitForZiririt = async (
  ziririt: Promise<void>,
  own: Promise<void> | null,
  waitMs: number,
): Promise<void> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeIsUp = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, Math.min(Math.max(waitMs, 0), MAX_TIMEOUT_MS));
  });
  await Promise.race([ziririt, Promise.all([own, timeIsUp])]);
  clearTimeout(timer);
};

const toMs = (time: Date | number | string): number => new Date(time).getTime();

const checkWholeNumber = (name: string, value: number, min: number): void => {
  if (!Number.isInteger(value) || value < min) {
    throw new ZiriritError('invalid-request', `${name} must be a whole number from ${min} up`);
  }
};
