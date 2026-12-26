// Needs the emulators: node --test scripts/firestore/backfill.test.mjs
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { Timestamp } from 'firebase-admin/firestore';
import { applyPlans } from './backfill/applyPlans.mjs';
import { planPosts } from './backfill/planners.mjs';
import { runBackfill } from './backfill/runBackfill.mjs';
import {
  findJourneyChanges,
  findPostChanges,
  findUserChanges,
} from './backfill/transformations.mjs';
import { connectToEmulators } from './shared/emulatorConnection.mjs';

const runNode = promisify(execFile);
const BACKFILL_SCRIPT = fileURLToPath(new URL('./backfill.mjs', import.meta.url));

// Other people use the same emulator, so every run here is limited to documents
// whose ids start with this run's own mark.
const testRunId = `backfilltest-${randomUUID()}`;
const toTestId = (name) => `${testRunId}-${name}`;

const userId = toTestId('mina');
const friendId = toTestId('omar');
const publicJourneyId = toTestId('garden');
const unmarkedJourneyId = toTestId('diary');
const emptyJourneyId = toTestId('empty');
const olderPostId = toTestId('older-post');
const newerPostId = toTestId('newer-post');
const diaryPostId = toTestId('diary-post');
const orphanPostId = toTestId('orphan-post');
const hiddenPostId = toTestId('hidden-post');

const createdAt = Timestamp.fromDate(new Date('2025-03-01T10:00:00Z'));
const newerPostCreatedAt = Timestamp.fromDate(new Date('2025-04-01T10:00:00Z'));

const createOldUser = (id, fields) => ({
  id,
  isPrivate: false,
  followersCount: 0,
  followingCount: 0,
  journeysCount: 0,
  stepsCount: 0,
  createdAt,
  updatedAt: createdAt,
  ...fields,
});

const createOldJourney = (id, fields) => ({
  id,
  userId,
  description: '',
  stepsCount: 0,
  createdAt,
  updatedAt: createdAt,
  ...fields,
});

const createOldPost = (id, fields) => ({
  id,
  userId,
  content: 'An old step',
  mediaFiles: [],
  hashtags: [],
  isMilestone: false,
  likesCount: 0,
  commentsCount: 0,
  createdAt,
  updatedAt: createdAt,
  ...fields,
});

const oldDocuments = {
  [`users/${userId}`]: createOldUser(userId, {
    username: 'mina_k',
    displayName: ' Mina Kang ',
    email: 'mina@example.com',
    followersCount: 40,
  }),
  // Already has an account document, written by the current app.
  [`users/${friendId}`]: createOldUser(friendId, {
    username: 'omar_h',
    displayName: 'Omar',
    email: 'old-omar@example.com',
    interests: ['health'],
  }),
  [`users/${friendId}/private/account`]: { email: 'omar@example.com', updatedAt: createdAt },
  [`follows/${friendId}_${userId}`]: { followerId: friendId, followingId: userId, createdAt },
  [`journeys/${publicJourneyId}`]: createOldJourney(publicJourneyId, {
    title: 'My Garden',
    isPrivate: false,
  }),
  [`journeys/${unmarkedJourneyId}`]: createOldJourney(unmarkedJourneyId, {
    title: 'Diary',
    category: 'gossip',
  }),
  [`journeys/${emptyJourneyId}`]: createOldJourney(emptyJourneyId, {
    title: 'Empty',
    isPrivate: false,
    stepsCount: 7,
  }),
  [`posts/${olderPostId}`]: createOldPost(olderPostId, {
    journeyId: publicJourneyId,
    hashtags: ['Garden', '#SPRING', 'garden', ' ', 'First Bloom'],
    likesCount: 12,
  }),
  [`posts/${olderPostId}/likes/${friendId}`]: {
    userId: friendId,
    postId: olderPostId,
    postType: 'progress_post',
    createdAt,
  },
  [`posts/${olderPostId}/comments/${toTestId('comment')}`]: {
    id: toTestId('comment'),
    userId: friendId,
    postId: olderPostId,
    postType: 'progress_post',
    content: 'Lovely',
    mediaFiles: [],
    hashtags: [],
    createdAt,
    updatedAt: createdAt,
  },
  [`posts/${newerPostId}`]: createOldPost(newerPostId, {
    journeyId: publicJourneyId,
    createdAt: newerPostCreatedAt,
  }),
  [`posts/${hiddenPostId}`]: createOldPost(hiddenPostId, {
    journeyId: publicJourneyId,
    isPrivate: true,
  }),
  [`posts/${diaryPostId}`]: createOldPost(diaryPostId, { journeyId: unmarkedJourneyId }),
  [`posts/${orphanPostId}`]: createOldPost(orphanPostId, { journeyId: toTestId('deleted') }),
};

const createdAccountPath = `users/${userId}/private/account`;
const lateLikePath = `posts/${newerPostId}/likes/${friendId}`;
const ownPaths = Object.keys(oldDocuments);

let connection;

const readOwnDocuments = async () => {
  const paths = [...ownPaths, createdAccountPath];
  const snapshots = await connection.firestore.getAll(
    ...paths.map((path) => connection.firestore.doc(path)),
  );
  return Object.fromEntries(snapshots.map((snapshot) => [snapshot.ref.path, snapshot.data()]));
};

const applyBackfill = () =>
  runBackfill({ firestore: connection.firestore, shouldApply: true, idPrefix: testRunId });

before(async () => {
  connection = await connectToEmulators();
  const batch = connection.firestore.batch();
  Object.entries(oldDocuments).forEach(([path, data]) => {
    batch.set(connection.firestore.doc(path), data);
  });
  await batch.commit();
});

after(async () => {
  const batch = connection.firestore.batch();
  [...ownPaths, createdAccountPath, lateLikePath].forEach((path) => {
    batch.delete(connection.firestore.doc(path));
  });
  await batch.commit();
  await connection.disconnect();
});

test('without --apply the script reports changes and writes nothing', async () => {
  const documentsBefore = await readOwnDocuments();
  const { stdout } = await runNode(process.execPath, [BACKFILL_SCRIPT, `--id-prefix=${testRunId}`]);

  assert.match(stdout, /Dry run: nothing was written/);
  assert.match(stdout, /users: 2 read, 2 to change/);
  assert.doesNotMatch(stdout, /mina@example\.com/);
  assert.deepEqual(await readOwnDocuments(), documentsBefore);
});

test('an unknown option is refused', async () => {
  await assert.rejects(runNode(process.execPath, [BACKFILL_SCRIPT, '--project=live']), {
    stderr: /Unknown option '--project'/,
  });
});

test('a like added while the backfill runs is not overwritten', async () => {
  const { firestore } = connection;
  const postReference = firestore.doc(`posts/${newerPostId}`);
  const plans = await planPosts(firestore, [await postReference.get()]);

  const likeBatch = firestore.batch();
  likeBatch.set(firestore.doc(lateLikePath), {
    userId: friendId,
    postId: newerPostId,
    postType: 'progress_post',
    createdAt,
  });
  likeBatch.update(postReference, { likesCount: 1 });
  await likeBatch.commit();
  await applyPlans(firestore, planPosts, plans);

  const post = (await postReference.get()).data();
  assert.equal(post.likesCount, 1);
  assert.equal(post.journeyTitle, 'My Garden');
  assert.equal(post.isPrivate, false);
});

test('applying brings every old document to the data contract', async () => {
  await applyBackfill();
  const documents = await readOwnDocuments();

  const { email, ...oldUserWithoutEmail } = oldDocuments[`users/${userId}`];
  assert.deepEqual(documents[`users/${userId}`], {
    ...oldUserWithoutEmail,
    displayNameLower: 'mina kang',
    interests: [],
    followersCount: 1,
    journeysCount: 3,
    stepsCount: 5,
  });
  assert.equal(documents[createdAccountPath].email, email);
  assert.ok(documents[createdAccountPath].updatedAt instanceof Timestamp);

  const friend = documents[`users/${friendId}`];
  assert.equal('email' in friend, false);
  assert.deepEqual(friend.interests, ['health']);
  assert.equal(friend.followingCount, 1);
  assert.equal(documents[`users/${friendId}/private/account`].email, 'omar@example.com');

  assert.deepEqual(documents[`journeys/${publicJourneyId}`], {
    ...oldDocuments[`journeys/${publicJourneyId}`],
    category: 'other',
    titleLower: 'my garden',
    stepsCount: 3,
    lastStepAt: newerPostCreatedAt,
  });
  assert.equal(documents[`journeys/${unmarkedJourneyId}`].isPrivate, true);
  assert.equal(documents[`journeys/${unmarkedJourneyId}`].category, 'other');
  assert.equal(documents[`journeys/${emptyJourneyId}`].stepsCount, 0);
  assert.equal(documents[`journeys/${emptyJourneyId}`].lastStepAt, null);

  assert.deepEqual(documents[`posts/${olderPostId}`], {
    ...oldDocuments[`posts/${olderPostId}`],
    isPrivate: false,
    journeyTitle: 'My Garden',
    journeyCategory: 'other',
    moment: null,
    hashtags: ['#garden', '#spring', '#firstbloom'],
    likesCount: 1,
    commentsCount: 1,
  });
  assert.equal(documents[`posts/${hiddenPostId}`].isPrivate, true);
  assert.equal(documents[`posts/${diaryPostId}`].isPrivate, true);
  assert.equal(documents[`posts/${diaryPostId}`].journeyTitle, 'Diary');

  const orphanPost = documents[`posts/${orphanPostId}`];
  assert.equal(orphanPost.isPrivate, true);
  assert.equal(orphanPost.journeyTitle, '');
  assert.equal(orphanPost.journeyCategory, 'other');
});

test('a second run finds nothing left to change', async () => {
  const documentsBefore = await readOwnDocuments();
  const results = await applyBackfill();

  assert.deepEqual(
    results.map(({ name, readCount, changedPlans }) => [name, readCount, changedPlans.length]),
    [
      ['users', 2, 0],
      ['journeys', 3, 0],
      ['posts', 5, 0],
    ],
  );
  assert.deepEqual(await readOwnDocuments(), documentsBefore);
});

test('documents that already follow the contract give no changes', () => {
  const userTotals = { followersCount: 1, followingCount: 2, journeysCount: 3, stepsCount: 4 };
  const user = {
    displayName: 'Jamie Park',
    displayNameLower: 'jamie park',
    interests: ['healing'],
    ...userTotals,
  };
  const journeyTotals = { stepsCount: 1, lastStepAt: createdAt };
  const journey = {
    title: 'Clay',
    titleLower: 'clay',
    category: 'creativity',
    isPrivate: false,
    ...journeyTotals,
  };
  const postTotals = { likesCount: 2, commentsCount: 0 };
  const post = {
    isPrivate: false,
    journeyTitle: 'Clay',
    journeyCategory: 'creativity',
    moment: 'up',
    hashtags: ['#clay'],
    ...postTotals,
  };

  assert.deepEqual(findUserChanges(user, userTotals), {});
  assert.deepEqual(findJourneyChanges(journey, journeyTotals), {});
  assert.deepEqual(findPostChanges(post, journey, postTotals), {});
});
