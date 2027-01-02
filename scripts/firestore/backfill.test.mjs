// Needs the emulators: node --test scripts/firestore/backfill.test.mjs
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { Timestamp } from 'firebase-admin/firestore';
import { applyPlans } from './backfill/applyPlans.mjs';
import { planPosts, planUsers } from './backfill/planners.mjs';
import { runBackfill } from './backfill/runBackfill.mjs';
import {
  findJourneyChanges,
  findPostChanges,
  findUserChanges,
} from './backfill/transformations.mjs';
import { findOldestUsernameOwners } from './backfill/usernames.mjs';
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
const exposedJourneyId = toTestId('exposed');
const olderPostId = toTestId('older-post');
const newerPostId = toTestId('newer-post');
const diaryPostId = toTestId('diary-post');
const orphanPostId = toTestId('orphan-post');
const hiddenPostId = toTestId('hidden-post');
const privateStepId = toTestId('private-step');
const pastStepId = toTestId('past-step');
const exposedStepId = toTestId('exposed-step');

// Usernames are shared by the whole emulator and shorter than ids.
const toTestUsername = (name) => `${name}_${testRunId.slice(-10)}`;
const GENERATED_USERNAME = /^[a-z]+_[a-z]+_[a-z]+$/;

const namesakeId = toTestId('namesake');
const lateNamesakeId = toTestId('late-namesake');
const reservedWordId = toTestId('reserved-word');
const invalidNameId = toTestId('invalid-name');
const namelessId = toTestId('nameless');
const reservedNameId = toTestId('reserved-name');
const racedNameId = toTestId('raced-name');
const usersWithUnusableNames = [
  namesakeId,
  lateNamesakeId,
  reservedWordId,
  invalidNameId,
  namelessId,
  reservedNameId,
  racedNameId,
];
const usersCount = usersWithUnusableNames.length + 2;

const createdAt = Timestamp.fromDate(new Date('2025-03-01T10:00:00Z'));
const newerPostCreatedAt = Timestamp.fromDate(new Date('2025-04-01T10:00:00Z'));
const latestCreatedAt = Timestamp.fromDate(new Date('2025-05-01T10:00:00Z'));
const longAgo = Timestamp.fromDate(new Date('2025-01-01T12:00:00Z'));

const createPhoto = (name) => ({
  type: 'image',
  originalUrl: `https://example.com/${name}.png`,
  gcsUrl: `https://example.com/${name}.png`,
});
const oldPhoto = createPhoto('old');
const newPhoto = createPhoto('new');
const exposedPhoto = createPhoto('exposed');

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
    username: toTestUsername('Mina'),
    displayName: ' Mina Kang ',
    email: 'mina@example.com',
    followersCount: 40,
  }),
  // Already has an account document, written by the current app.
  [`users/${friendId}`]: createOldUser(friendId, {
    username: toTestUsername('omar'),
    displayName: 'Omar',
    email: 'old-omar@example.com',
    interests: ['health'],
  }),
  [`users/${friendId}/private/account`]: { email: 'omar@example.com', updatedAt: createdAt },
  // Both came after Mina, who keeps the name. Lowercase makes them the same.
  [`users/${namesakeId}`]: createOldUser(namesakeId, {
    username: toTestUsername('mina'),
    displayName: 'Other Mina',
    createdAt: newerPostCreatedAt,
  }),
  [`users/${lateNamesakeId}`]: createOldUser(lateNamesakeId, {
    username: toTestUsername('MINA'),
    displayName: 'Third Mina',
    createdAt: newerPostCreatedAt,
  }),
  [`users/${reservedWordId}`]: createOldUser(reservedWordId, {
    username: 'Admin',
    displayName: 'Ada',
  }),
  [`users/${invalidNameId}`]: createOldUser(invalidNameId, {
    username: 'jo.hn doe',
    displayName: 'John',
  }),
  [`users/${namelessId}`]: createOldUser(namelessId, {}),
  // A name that somebody else reserved in the app, whoever is older.
  [`users/${reservedNameId}`]: createOldUser(reservedNameId, {
    username: toTestUsername('lena'),
    displayName: 'Lena',
  }),
  [`usernames/${toTestUsername('lena')}`]: { userId: toTestId('new-lena'), createdAt },
  [`users/${racedNameId}`]: createOldUser(racedNameId, {
    username: toTestUsername('raced'),
    displayName: 'Rae',
  }),
  [`follows/${friendId}_${userId}`]: { followerId: friendId, followingId: userId, createdAt },
  [`journeys/${publicJourneyId}`]: createOldJourney(publicJourneyId, {
    title: 'My Garden',
    isPrivate: false,
    // The cover used to be the first photo; now it is the newest.
    coverImageUrl: oldPhoto.originalUrl,
  }),
  [`journeys/${unmarkedJourneyId}`]: createOldJourney(unmarkedJourneyId, {
    title: 'Diary',
    category: 'gossip',
  }),
  [`journeys/${emptyJourneyId}`]: createOldJourney(emptyJourneyId, {
    title: 'Empty',
    isPrivate: false,
    coverImageUrl: oldPhoto.originalUrl,
    stepsCount: 7,
  }),
  // Its cover is a photo of its only step, which is private.
  [`journeys/${exposedJourneyId}`]: createOldJourney(exposedJourneyId, {
    title: 'Exposed',
    isPrivate: false,
    coverImageUrl: exposedPhoto.originalUrl,
    stepsCount: 1,
  }),
  [`posts/${exposedStepId}`]: createOldPost(exposedStepId, {
    journeyId: exposedJourneyId,
    isPrivate: true,
    isStepPrivate: true,
    mediaFiles: [exposedPhoto],
  }),
  [`posts/${olderPostId}`]: createOldPost(olderPostId, {
    journeyId: publicJourneyId,
    hashtags: ['Garden', '#SPRING', 'garden', ' ', 'First Bloom'],
    likesCount: 12,
    mediaFiles: [oldPhoto],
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
    mediaFiles: [newPhoto, oldPhoto],
  }),
  [`posts/${hiddenPostId}`]: createOldPost(hiddenPostId, {
    journeyId: publicJourneyId,
    isPrivate: true,
  }),
  // Both were shared after all the others, and neither may change what the journey shows.
  [`posts/${privateStepId}`]: createOldPost(privateStepId, {
    journeyId: publicJourneyId,
    isPrivate: true,
    isStepPrivate: true,
    createdAt: latestCreatedAt,
    happenedAt: latestCreatedAt,
    mediaFiles: [createPhoto('secret')],
  }),
  [`posts/${pastStepId}`]: createOldPost(pastStepId, {
    journeyId: publicJourneyId,
    createdAt: latestCreatedAt,
    happenedAt: longAgo,
    mediaFiles: [createPhoto('long-ago')],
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

const readUser = async (id) => (await connection.firestore.doc(`users/${id}`).get()).data();

const readUsernameOwner = async (username) =>
  (await connection.firestore.doc(`usernames/${username}`).get()).get('userId');

const findOwnUsernames = async () => {
  const { docs } = await connection.firestore
    .collection('usernames')
    .where('userId', '>=', testRunId)
    .where('userId', '<=', `${testRunId}\uf8ff`)
    .get();
  return docs;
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
  const usernames = await findOwnUsernames();
  const batch = connection.firestore.batch();
  usernames.forEach(({ ref }) => batch.delete(ref));
  [...ownPaths, createdAccountPath, lateLikePath].forEach((path) => {
    batch.delete(connection.firestore.doc(path));
  });
  await batch.commit();
  await connection.disconnect();
});

test('without --apply the script reports changes and writes nothing', async () => {
  const documentsBefore = await readOwnDocuments();
  const usernamesBefore = await findOwnUsernames();
  const { stdout } = await runNode(process.execPath, [BACKFILL_SCRIPT, `--id-prefix=${testRunId}`]);

  assert.match(stdout, /Dry run: nothing was written/);
  assert.ok(stdout.includes(`users: ${usersCount} read, ${usersCount} to change`));
  assert.doesNotMatch(stdout, /mina@example\.com/);
  assert.deepEqual(await readOwnDocuments(), documentsBefore);
  assert.equal((await findOwnUsernames()).length, usernamesBefore.length);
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

test('a username that somebody takes while the backfill runs stays theirs', async () => {
  const { firestore } = connection;
  const username = toTestUsername('raced');
  const newOwnerId = toTestId('new-owner');
  const oldestOwners = await findOldestUsernameOwners(firestore);
  const planTestUsers = (_, snapshots) => planUsers(firestore, snapshots, oldestOwners);
  const plans = await planTestUsers(firestore, [
    await firestore.doc(`users/${racedNameId}`).get(),
    await firestore.doc(`users/${friendId}`).get(),
  ]);

  assert.equal(plans[0].newDocuments[0].reference.id, username);
  await firestore.doc(`usernames/${username}`).create({ userId: newOwnerId, createdAt });
  await applyPlans(firestore, planTestUsers, plans);

  const racedUser = await readUser(racedNameId);
  assert.match(racedUser.username, GENERATED_USERNAME);
  assert.equal(racedUser.isUsernameChosen, false);
  assert.equal(await readUsernameOwner(username), newOwnerId);
  assert.equal(await readUsernameOwner(racedUser.username), racedNameId);
  // The other user of the refused batch is not left out.
  assert.equal(await readUsernameOwner(toTestUsername('omar')), friendId);
});

test('applying brings every old document to the data contract', async () => {
  await applyBackfill();
  const documents = await readOwnDocuments();

  const { email, ...oldUserWithoutEmail } = oldDocuments[`users/${userId}`];
  assert.deepEqual(documents[`users/${userId}`], {
    ...oldUserWithoutEmail,
    username: toTestUsername('mina'),
    displayNameLower: 'mina kang',
    interests: [],
    followersCount: 1,
    journeysCount: 4,
    // All but the two private steps.
    stepsCount: 6,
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
    stepsCount: 4,
    lastStepAt: newerPostCreatedAt,
    coverImageUrl: newPhoto.originalUrl,
  });
  assert.equal(documents[`journeys/${unmarkedJourneyId}`].isPrivate, true);
  assert.equal(documents[`journeys/${unmarkedJourneyId}`].category, 'other');
  assert.equal(documents[`journeys/${emptyJourneyId}`].stepsCount, 0);
  assert.equal(documents[`journeys/${emptyJourneyId}`].lastStepAt, null);
  assert.equal(documents[`journeys/${emptyJourneyId}`].coverImageUrl, oldPhoto.originalUrl);
  assert.equal(documents[`journeys/${exposedJourneyId}`].stepsCount, 0);
  assert.equal('coverImageUrl' in documents[`journeys/${exposedJourneyId}`], false);

  assert.deepEqual(documents[`posts/${olderPostId}`], {
    ...oldDocuments[`posts/${olderPostId}`],
    isPrivate: false,
    journeyTitle: 'My Garden',
    journeyCategory: 'other',
    moment: null,
    hashtags: ['#garden', '#spring', '#firstbloom'],
    likesCount: 1,
    commentsCount: 1,
    happenedAt: createdAt,
  });
  assert.equal(documents[`posts/${hiddenPostId}`].isPrivate, true);
  assert.deepEqual(documents[`posts/${newerPostId}`].happenedAt, newerPostCreatedAt);
  assert.deepEqual(documents[`posts/${pastStepId}`].happenedAt, longAgo);
  assert.equal(documents[`posts/${pastStepId}`].isPrivate, false);
  assert.equal(documents[`posts/${privateStepId}`].isPrivate, true);
  assert.equal(documents[`posts/${privateStepId}`].isStepPrivate, true);
  assert.deepEqual(documents[`posts/${privateStepId}`].happenedAt, latestCreatedAt);
  assert.equal(documents[`posts/${diaryPostId}`].isPrivate, true);
  assert.equal(documents[`posts/${diaryPostId}`].journeyTitle, 'Diary');

  const orphanPost = documents[`posts/${orphanPostId}`];
  assert.equal(orphanPost.isPrivate, true);
  assert.equal(orphanPost.journeyTitle, '');
  assert.equal(orphanPost.journeyCategory, 'other');
});

test('applying gives every user a username of their own', async () => {
  assert.equal(await readUsernameOwner(toTestUsername('mina')), userId);
  assert.equal(await readUsernameOwner(toTestUsername('omar')), friendId);
  assert.equal(await readUsernameOwner(toTestUsername('lena')), toTestId('new-lena'));
  assert.equal('isUsernameChosen' in (await readUser(userId)), false);

  const renamedUsers = await Promise.all(usersWithUnusableNames.map(readUser));
  const owners = await Promise.all(renamedUsers.map(({ username }) => readUsernameOwner(username)));
  renamedUsers.forEach(({ username, isUsernameChosen }) => {
    assert.match(username, GENERATED_USERNAME);
    assert.equal(isUsernameChosen, false);
  });
  assert.deepEqual(owners, usersWithUnusableNames);

  const nameless = await readUser(namelessId);
  assert.equal(nameless.displayNameLower, nameless.username);
});

test('a second run finds nothing left to change', async () => {
  const documentsBefore = await readOwnDocuments();
  const results = await applyBackfill();

  assert.deepEqual(
    results.map(({ name, readCount, changedPlans }) => [name, readCount, changedPlans.length]),
    [
      ['users', usersCount, 0],
      ['journeys', 4, 0],
      ['posts', 8, 0],
    ],
  );
  assert.deepEqual(await readOwnDocuments(), documentsBefore);
});

test('a missing reservation is made even when the user needs no other change', async () => {
  const username = toTestUsername('omar');
  const userBefore = await readUser(friendId);
  await connection.firestore.doc(`usernames/${username}`).delete();
  await applyBackfill();

  assert.equal(await readUsernameOwner(username), friendId);
  assert.deepEqual(await readUser(friendId), userBefore);
});

test('documents that already follow the contract give no changes', () => {
  const userTotals = { followersCount: 1, followingCount: 2, journeysCount: 3, stepsCount: 4 };
  const usernameFields = { username: 'jamiepark' };
  const user = {
    ...usernameFields,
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
    happenedAt: createdAt,
    ...postTotals,
  };

  assert.deepEqual(findUserChanges(user, usernameFields, userTotals), {});
  assert.deepEqual(findJourneyChanges(journey, journeyTotals), {});
  assert.deepEqual(findPostChanges(post, journey, postTotals), {});
});

test('a post gets the community of its journey, and no journey loses its own', () => {
  const totals = { likesCount: 0, commentsCount: 0 };
  const findCommunityChange = (post, journey) => {
    const changes = findPostChanges(post, journey, totals);
    return 'journeyCommunity' in changes ? changes.journeyCommunity : 'no change';
  };
  const gameJourney = { title: 'Chess', community: 'game' };

  assert.equal(findCommunityChange({}, gameJourney), 'game');
  assert.equal(findCommunityChange({ journeyCommunity: null }, gameJourney), 'game');
  assert.equal(findCommunityChange({ journeyCommunity: 'language-learning' }, gameJourney), 'game');
  assert.equal(findCommunityChange({ journeyCommunity: 'game' }, gameJourney), 'no change');
  assert.equal('community' in findJourneyChanges(gameJourney, {}), false);

  // Null and missing mean the same, on both sides.
  [{ title: 'Clay' }, { title: 'Clay', community: null }, null].forEach((journey) => {
    assert.equal(findCommunityChange({}, journey), 'no change');
    assert.equal(findCommunityChange({ journeyCommunity: null }, journey), 'no change');
    assert.equal(findCommunityChange({ journeyCommunity: 'game' }, journey), null);
  });
  assert.equal('community' in findJourneyChanges({ title: 'Clay' }, {}), false);
});
