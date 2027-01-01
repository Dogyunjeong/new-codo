// Needs no emulators: node --test scripts/firestore/shared/stepTotals.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Timestamp } from 'firebase-admin/firestore';
import { findPostChanges } from '../backfill/transformations.mjs';
import { countSteps, findCoverRemoval, getJourneyTotals } from './stepTotals.mjs';

const toTime = (day) => Timestamp.fromDate(new Date(`2025-03-${day}T10:00:00Z`));
const toPhotos = (...names) => names.map((name) => ({ type: 'image', originalUrl: name }));

const oldPost = { createdAt: toTime('05'), mediaFiles: toPhotos('old') };
const sharedLater = {
  isStepPrivate: false,
  createdAt: toTime('20'),
  happenedAt: toTime('01'),
  mediaFiles: toPhotos('long-ago'),
};
const privatePost = {
  isStepPrivate: true,
  createdAt: toTime('25'),
  happenedAt: toTime('25'),
  mediaFiles: toPhotos('secret'),
};

test('a private step shows in no total', () => {
  assert.equal(countSteps([oldPost, privatePost, sharedLater]), 2);
  assert.deepEqual(getJourneyTotals([privatePost, oldPost]), {
    stepsCount: 1,
    lastStepAt: oldPost.createdAt,
    coverImageUrl: 'old',
  });
  assert.deepEqual(getJourneyTotals([privatePost]), { stepsCount: 0, lastStepAt: null });
});

test('a step dated in the past is not the last one, and does not give the cover', () => {
  assert.deepEqual(getJourneyTotals([sharedLater, oldPost]), {
    stepsCount: 2,
    lastStepAt: oldPost.createdAt,
    coverImageUrl: 'old',
  });
});

test('steps that happened at the same moment stand in the order they were shared', () => {
  const sameDay = { happenedAt: toTime('01'), mediaFiles: toPhotos('first') };
  const first = { ...sameDay, createdAt: toTime('10') };
  const second = { ...sameDay, createdAt: toTime('11'), mediaFiles: toPhotos('second') };

  assert.equal(getJourneyTotals([first, second]).coverImageUrl, 'second');
  assert.equal(getJourneyTotals([second, first]).coverImageUrl, 'second');
});

test('a post without any date counts, but gives no last date', () => {
  assert.deepEqual(getJourneyTotals([{}]), { stepsCount: 1, lastStepAt: null });
  assert.equal(getJourneyTotals([{}, oldPost]).lastStepAt, oldPost.createdAt);
});

test('a stored cover goes only when it is a photo of a private step', () => {
  const stepWithoutPhoto = { ...oldPost, mediaFiles: [] };
  const isRemoved = (coverImageUrl, posts) =>
    'coverImageUrl' in findCoverRemoval({ coverImageUrl }, posts);

  assert.equal(isRemoved('secret', [stepWithoutPhoto, privatePost]), true);
  assert.equal(
    isRemoved('secret', [{ isStepPrivate: true, mediaFiles: [{ type: 'image', gcsUrl: 'secret' }] }]),
    true,
  );
  assert.equal(isRemoved('own-cover', [stepWithoutPhoto, privatePost]), false);
  assert.equal(isRemoved(undefined, [privatePost]), false);
  // The photo of another step takes its place.
  assert.equal(isRemoved('secret', [oldPost, privatePost]), false);
});

test('the backfill fills in a missing date and keeps private steps private', () => {
  const journey = { title: 'Clay', category: 'creativity', isPrivate: false };
  const totals = { likesCount: 0, commentsCount: 0 };
  const findChanges = (post) => findPostChanges(post, journey, totals);

  assert.deepEqual(findChanges(oldPost).happenedAt, oldPost.createdAt);
  assert.equal('happenedAt' in findChanges(sharedLater), false);
  assert.equal('happenedAt' in findChanges({}), false);
  assert.equal('isPrivate' in findChanges({ ...privatePost, isPrivate: true }), false);
  assert.equal(findChanges({ ...privatePost, isPrivate: false }).isPrivate, true);
  assert.equal(findChanges(sharedLater).isPrivate, false);
});
