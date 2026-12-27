import type { ProgressPost } from '@base/shared-types';
import { describe, expect, it } from 'vitest';
import {
  rankForHome,
  takePage,
} from '../../../../packages/shared-api-controllers/src/firestore/numberedPages.mts';

const toPost = (id: string, minute: number, details: Partial<ProgressPost> = {}): ProgressPost => ({
  id,
  userId: 'somebody',
  journeyId: 'runs',
  journeyTitle: 'Runs',
  journeyCategory: 'health',
  isPrivate: false,
  content: id,
  isMilestone: false,
  moment: null,
  likesCount: 0,
  commentsCount: 0,
  createdAt: new Date(2026, 0, 1, 8, minute),
  updatedAt: new Date(2026, 0, 1, 8, minute),
  ...details,
});

const POSTS = [
  toPost('older', 1),
  toPost('newer', 2),
  toPost('commented', 0, { commentsCount: 3 }),
  toPost('liked', 0, { likesCount: 2 }),
  toPost('milestone', 0, { isMilestone: true }),
  toPost('own', 0, { userId: 'me' }),
];

const toIds = (posts: ProgressPost[]): string[] => posts.map((post) => post.id);

describe('the page-numbered home feed', () => {
  it('ranks own posts, milestones, likes and comments, then the newest', () => {
    expect(toIds(rankForHome(POSTS, 'me'))).toEqual([
      'own',
      'milestone',
      'liked',
      'commented',
      'newer',
      'older',
    ]);
  });

  it('puts no post first as an own one when nobody is signed in', () => {
    expect(toIds(rankForHome(POSTS, null))[0]).toBe('milestone');
  });

  it('cuts out one page, and gives nothing after the last', () => {
    expect(takePage([1, 2, 3, 4, 5], 2, 2)).toEqual([3, 4]);
    expect(takePage([1, 2, 3, 4, 5], 4, 2)).toEqual([]);
  });
});
