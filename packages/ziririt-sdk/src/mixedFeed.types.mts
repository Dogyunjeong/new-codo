import type { PartnerPost, PartnerPostPage } from '@base/shared-types';

export interface OwnEntry<T> {
  type: 'own';
  /** Stays the same for the same item, and no other entry has it. */
  key: string;
  item: T;
}

export interface ZiriritEntry {
  type: 'ziririt';
  /** Stays the same for the same post, and no other entry has it. */
  key: string;
  post: PartnerPost;
}

export type MixedFeedEntry<T> = OwnEntry<T> | ZiriritEntry;

export interface OwnPage<T, Cursor> {
  items: T[];
  /** Null or undefined when there is nothing more to load. */
  nextCursor: Cursor | null | undefined;
}

/** What a placement function decides on: the next one of each side. */
export interface PlacementChoice<T> {
  item: T;
  post: PartnerPost;
  /** How many of each were placed since the start, those removed later included. */
  ownCount: number;
  ziriritCount: number;
  /** The entry right before this place, or null at the top. */
  previous: MixedFeedEntry<T> | null;
}

export type MixedFeedPlacement<T> =
  /** Newest first. Your own pages must come newest first too. */
  | { type: 'time'; getOwnTime: (item: T) => Date | number | string }
  /** One Ziririt post after the first `startAfter` own posts, then after every `ownPosts`. */
  | {
      type: 'every';
      ownPosts: number;
      /** The same as `ownPosts` when left out. 0 puts a Ziririt post at the top. */
      startAfter?: number;
    }
  /** Asked for each place for which both sides have something. */
  | ((choice: PlacementChoice<T>) => 'own' | 'ziririt');

export interface MixedFeedOptions<T, Cursor = unknown> {
  /** Your own list. The cursor is null for the first page, then the one you gave last. */
  loadOwnPage(cursor: Cursor | null): Promise<OwnPage<T, Cursor>>;
  /** What makes an item different from the others, such as its id. */
  getOwnKey: (item: T) => string;
  /**
   * Usually `(cursor) => ziririt.listPosts({ cursor })`, with a filter if you want one.
   * Leave it out to switch Ziririt off.
   */
  loadZiriritPage?: ((cursor: string | null) => Promise<PartnerPostPage>) | null;
  placement: MixedFeedPlacement<T>;
  /** How many entries `loadMore` adds. 20 by default. */
  pageSize?: number;
  /** After the last own post: the rest of Ziririt's (the default), or nothing. */
  afterOwnEnds?: 'ziririt' | 'nothing';
  /**
   * How long own posts may be held back for Ziririt, counted from the start of `loadMore`.
   * 1000 by default. They are not held back at all while Ziririt is failing.
   */
  ziriritWaitMs?: number;
  /**
   * Told once when Ziririt starts to fail or is too slow, and again only after it worked
   * in between or after `reset`. A `ZiriritError`, unless your `loadZiriritPage` throws others.
   */
  onZiriritError?: (error: unknown) => void;
}

export interface MixedFeed<T> {
  /** All entries so far. A new array after every change, never changed in place. */
  readonly entries: readonly MixedFeedEntry<T>[];
  /** False when `loadMore` has nothing more to add. */
  readonly hasMore: boolean;
  /**
   * Loads one more page and gives all entries so far. Calls at the same time share one
   * load. Rejects with your own error when `loadOwnPage` fails; call it again to retry.
   */
  loadMore(): Promise<readonly MixedFeedEntry<T>[]>;
  /** Starts over with an empty list. What is still loading is dropped. Loads nothing. */
  reset(): void;
  /** Takes entries out, and keeps them out of later pages until `reset`. */
  remove(predicate: (entry: MixedFeedEntry<T>) => boolean): readonly MixedFeedEntry<T>[];
  /** Puts a changed entry in the place of the one with the same key, such as after a reaction. */
  replace(entry: MixedFeedEntry<T>): readonly MixedFeedEntry<T>[];
}
