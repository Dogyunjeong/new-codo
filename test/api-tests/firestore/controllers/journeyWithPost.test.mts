import { FileTypes, type Journey, type ProgressPost } from '@base/shared-types';
import { describe, expect, it } from 'vitest';
import { toJourneyWithPost } from '../../../../packages/shared-api-controllers/src/firestore/journeyWithPost.mts';

const SAVED_AT = new Date('2026-12-01T08:00:00Z');

const toPost = (photoUrl?: string): ProgressPost => ({
  id: 'post',
  userId: 'owner',
  journeyId: 'runs',
  journeyTitle: 'Runs',
  journeyCategory: 'health',
  isPrivate: false,
  content: 'Ran five.',
  mediaFiles: photoUrl ? [{ type: FileTypes.MediaType.IMAGE, originalUrl: photoUrl }] : [],
  isMilestone: false,
  moment: null,
  likesCount: 0,
  commentsCount: 0,
  createdAt: SAVED_AT,
  updatedAt: SAVED_AT,
});

const toJourney = (coverImageUrl?: string): Journey => ({
  id: 'runs',
  userId: 'owner',
  title: 'Runs',
  titleLower: 'runs',
  category: 'health',
  isPrivate: false,
  stepsCount: 2,
  coverImageUrl,
  createdAt: SAVED_AT,
  updatedAt: SAVED_AT,
});

const withoutPhotos = { latestPost: undefined, newestPhotoUrl: undefined };

describe('the journey a post is saved in', () => {
  it('counts a new post and shows its photo as the cover', () => {
    const changes = toJourneyWithPost(toJourney('older'), {
      post: toPost('new'),
      savedPost: null,
      remainingPosts: null,
    });

    expect(changes).toMatchObject({ coverImageUrl: 'new', lastStepAt: SAVED_AT });
    expect(changes).toHaveProperty('stepsCount');
  });

  it('keeps the cover for a new post without photos', () => {
    const changes = toJourneyWithPost(toJourney('older'), {
      post: toPost(),
      savedPost: null,
      remainingPosts: null,
    });

    expect(changes.coverImageUrl).toBe('older');
  });

  it('does not count a post again that it already has', () => {
    const changes = toJourneyWithPost(toJourney('first'), {
      post: toPost('second'),
      savedPost: toPost('first'),
      remainingPosts: withoutPhotos,
    });

    expect(changes.coverImageUrl).toBe('second');
    expect(changes).not.toHaveProperty('stepsCount');
  });

  it('goes back to the newest older photo when the post lost its own', () => {
    const changes = toJourneyWithPost(toJourney('first'), {
      post: toPost(),
      savedPost: toPost('first'),
      remainingPosts: { latestPost: undefined, newestPhotoUrl: 'older' },
    });

    expect(changes.coverImageUrl).toBe('older');
  });

  it('refuses to save when the older photos were never looked up', () => {
    expect(() =>
      toJourneyWithPost(toJourney('first'), {
        post: toPost(),
        savedPost: toPost('first'),
        remainingPosts: null,
      }),
    ).toThrow('The step changed while saving it');
  });
});
