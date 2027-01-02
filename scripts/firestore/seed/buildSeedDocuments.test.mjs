// Needs no emulators: node --test scripts/firestore/seed/buildSeedDocuments.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Timestamp } from 'firebase-admin/firestore';
import { findJourneyChanges, findPostChanges } from '../backfill/transformations.mjs';
import { countSteps, getJourneyTotals } from '../shared/stepTotals.mjs';
import { buildSeedDocuments } from './buildSeedDocuments.mjs';
import { toSeedId } from './seedIds.mjs';

const documents = buildSeedDocuments(new Date('2025-06-15T18:00:00Z'));

/** Dates come back from Firestore as timestamps. */
const toStoredData = ({ data }) =>
  Object.fromEntries(
    Object.entries(data).map(([field, value]) => [
      field,
      value instanceof Date ? Timestamp.fromDate(value) : value,
    ]),
  );

const posts = documents.posts.map(toStoredData);
const journeys = documents.journeys.map(toStoredData);
const privateSteps = posts.filter((post) => post.isStepPrivate);

const findJourney = (journeyId) => journeys.find(({ id }) => id === journeyId);
const findPostsOfJourney = (journeyId) => posts.filter((post) => post.journeyId === journeyId);

test('the backfill finds nothing to change in seeded posts and journeys', () => {
  const noReactions = { likesCount: 0, commentsCount: 0 };

  posts.forEach((post) => {
    const seededPost = { ...post, ...noReactions };
    assert.deepEqual(findPostChanges(seededPost, findJourney(post.journeyId), noReactions), {});
  });
  journeys.forEach((journey) => {
    const totals = getJourneyTotals(findPostsOfJourney(journey.id));
    assert.deepEqual(findJourneyChanges({ ...journey, ...totals }, totals), {});
  });
});

test('the journey about Korean is in the language community with its steps, all others in none', () => {
  const communities = new Map(journeys.map(({ id, community }) => [id, community]));
  const koreanJourneyId = toSeedId('grandmothers-korean');

  assert.equal(communities.get(koreanJourneyId), 'language-learning');
  communities.forEach((community, id) => {
    assert.ok(id === koreanJourneyId || community === null);
  });
  assert.ok(findPostsOfJourney(koreanJourneyId).length > 0);
  posts.forEach((post) => {
    assert.equal(post.journeyCommunity, communities.get(post.journeyId));
  });
});

test('one private step is the latest of a public journey, and nothing public tells', () => {
  assert.equal(privateSteps.length, 1);
  const [privateStep] = privateSteps;
  const journey = findJourney(privateStep.journeyId);
  const journeyPosts = findPostsOfJourney(journey.id);
  const totals = getJourneyTotals(journeyPosts);

  assert.equal(privateStep.isPrivate, true);
  assert.equal(journey.isPrivate, false);
  assert.equal(totals.stepsCount, journeyPosts.length - 1);
  assert.ok(totals.lastStepAt < privateStep.happenedAt);
  assert.ok(journey.updatedAt < privateStep.createdAt);
  assert.notEqual(totals.coverImageUrl, privateStep.mediaFiles[0].originalUrl);
  assert.equal(countSteps(posts), posts.length - 1);
});

test('nobody else reacted to a private step or quotes it', () => {
  const hiddenPosts = posts.filter((post) => post.isPrivate);
  const isAboutHiddenPost = ({ data }) =>
    hiddenPosts.some(({ id }) => id === data.postId || id === data.stepId);

  assert.deepEqual(
    [...documents.likes, ...documents.comments, ...documents.savedSteps].filter(isAboutHiddenPost),
    [],
  );
  assert.deepEqual(
    posts.filter((post) => hiddenPosts.some(({ id }) => id === post.inspiredFromPostId)),
    [],
  );
});

test('a step dated in the past was shared last but comes first in its journey', () => {
  const [pastStep, ...otherPastSteps] = posts.filter((post) => post.happenedAt < post.createdAt);
  assert.deepEqual(otherPastSteps, []);

  findPostsOfJourney(pastStep.journeyId)
    .filter((post) => post !== pastStep)
    .forEach((post) => {
      assert.ok(pastStep.createdAt > post.createdAt);
      assert.ok(pastStep.happenedAt < post.happenedAt);
    });
});

test('a step that inspired others was shared before them', () => {
  const inspiredPosts = posts.filter((post) => post.inspiredFromPostId);
  const inspiringPosts = inspiredPosts.map(({ inspiredFromPostId }) =>
    posts.find(({ id }) => id === inspiredFromPostId),
  );

  inspiredPosts.forEach((post, index) => {
    assert.ok(inspiringPosts[index].createdAt < post.createdAt);
    assert.notEqual(inspiringPosts[index].userId, post.userId);
  });
});
