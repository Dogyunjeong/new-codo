import type { ProgressPost } from '@base/shared-types';
import { describe, expect, it, vi } from 'vitest';
import {
  getQuotedUserIds,
  withoutQuotesOf,
  withoutQuotesOfMissingUsers,
  withoutQuotesOfUnreadablePosts,
} from '../../../../packages/shared-api-controllers/src/firestore/stepQuotes.mts';
import type { StoredUser } from '../../../../packages/shared-api-controllers/src/firestore/types.mts';

const createPost = (id: string, quote?: { authorId?: unknown; stepId?: string }): ProgressPost =>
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

describe('leaving out the quotes of steps that the reader may not read', () => {
  it('keeps every post and all other quotes, whoever they are from', () => {
    const quoteOfPrivateStep = createPost('quote of private step', { stepId: 'private' });
    const allPosts = [...posts, quoteOfPrivateStep];
    const shownPosts = withoutQuotesOfUnreadablePosts(allPosts, (postId) => postId !== 'private');

    expect(shownPosts.map(({ id }) => id)).toEqual(allPosts.map(({ id }) => id));
    expect(getQuotingPostIds(shownPosts)).toEqual(['old quote', 'quote of mina', 'quote of theo']);
  });
});

describe('leaving out the quotes of deleted accounts', () => {
  it('keeps the quotes of people who were found, and old quotes', () => {
    const usersById = new Map([['mina', { id: 'mina' } as StoredUser]]);
    const shownPosts = withoutQuotesOfMissingUsers(posts, usersById);

    expect(getQuotingPostIds(shownPosts)).toEqual(['old quote', 'quote of mina']);
  });

  it('looks up everyone who is quoted', () => {
    expect(getQuotedUserIds(posts)).toEqual(['mina', 'theo']);
  });

  it.each(['', 'a/b', '.', '..', '__name__', 'a'.repeat(129), 5, null, { id: 'mina' }])(
    'does not look up %j, which no user can have as id',
    (authorId) => {
      const forgedQuote = createPost('forged quote', { authorId });

      expect(getQuotedUserIds([forgedQuote, quoteOfMina])).toEqual(['mina']);
    },
  );
});
