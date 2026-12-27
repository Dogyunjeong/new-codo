import type { ProgressPost } from '@base/shared-types';
import type { FirestoreContext } from '@base/shared-api-controllers/firestore';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  withoutQuotesOf,
  withoutQuotesOfDeletedAccounts,
} from '../../../../packages/shared-api-controllers/src/firestore/stepQuotes.mts';

const mocks = vi.hoisted(() => ({ getUsersById: vi.fn() }));

vi.mock('../../../../packages/shared-api-controllers/src/firestore/documentLookups.mts', () => ({
  getUsersById: mocks.getUsersById,
}));

const ctx = {} as FirestoreContext;

const createPost = (id: string, quote?: { authorId?: unknown }): ProgressPost =>
  ({
    id,
    ...(quote && {
      inspiredBy: { stepId: 'step', authorUsername: 'name', excerpt: 'x', ...quote },
    }),
  }) as ProgressPost;

const getQuotingPostIds = (posts: ProgressPost[]): string[] =>
  posts.filter(({ inspiredBy }) => inspiredBy).map(({ id }) => id);

const plainPost = createPost('plain');
const oldQuote = createPost('old quote', {});
const quoteOfMina = createPost('quote of mina', { authorId: 'mina' });
const quoteOfTheo = createPost('quote of theo', { authorId: 'theo' });
const posts = [plainPost, oldQuote, quoteOfMina, quoteOfTheo];

beforeEach(() => {
  vi.resetAllMocks();
  mocks.getUsersById.mockResolvedValue(new Map([['mina', { id: 'mina' }]]));
});

describe('leaving out the quotes of some authors', () => {
  it('keeps every post, and the quotes of all others', () => {
    const shownPosts = withoutQuotesOf(posts, (authorId) => authorId === 'mina');

    expect(shownPosts.map(({ id }) => id)).toEqual(posts.map(({ id }) => id));
    expect(getQuotingPostIds(shownPosts)).toEqual(['old quote', 'quote of theo']);
    expect(getQuotingPostIds(posts)).toEqual(['old quote', 'quote of mina', 'quote of theo']);
  });

  it('never asks about a quote without an author id', () => {
    const isAuthorLeftOut = vi.fn(() => true);

    expect(getQuotingPostIds(withoutQuotesOf(posts, isAuthorLeftOut))).toEqual(['old quote']);
    expect(isAuthorLeftOut.mock.calls).toEqual([['mina'], ['theo']]);
  });
});

describe('leaving out the quotes of deleted accounts', () => {
  it('looks up all quoted people at once', async () => {
    const shownPosts = await withoutQuotesOfDeletedAccounts(ctx, posts);

    expect(getQuotingPostIds(shownPosts)).toEqual(['old quote', 'quote of mina']);
    expect(mocks.getUsersById.mock.calls).toEqual([[ctx, ['mina', 'theo']]]);
  });

  it.each(['', 'a/b', '.', '..', '__name__', 'a'.repeat(129), 5, null, { id: 'mina' }])(
    'does not look up %j, which no user can have as id',
    async (authorId) => {
      const forgedQuote = createPost('forged quote', { authorId });

      await withoutQuotesOfDeletedAccounts(ctx, [forgedQuote, quoteOfMina]);
      expect(mocks.getUsersById.mock.calls).toEqual([[ctx, ['mina']]]);
    },
  );

  it('fails when the lookup fails', async () => {
    const offline = new Error('No connection');
    mocks.getUsersById.mockRejectedValueOnce(offline);

    await expect(withoutQuotesOfDeletedAccounts(ctx, posts)).rejects.toBe(offline);
  });
});
