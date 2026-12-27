import assert from 'node:assert/strict';
import {
  collection,
  doc,
  increment,
  setDoc,
  setLogLevel,
  writeBatch,
  type DocumentData,
  type Firestore,
} from 'firebase/firestore';
import { afterAll } from 'vitest';
import { FIRESTORE_EMULATOR_PORT } from '../support/emulatorPorts.mts';
import { signInNewUser, type SignedInFirebase } from '../support/signedInFirebase.mts';

// Refused requests are expected here; without this the SDK logs each of them.
setLogLevel('silent');

const ADMIN_DOCUMENTS_URL =
  `http://127.0.0.1:${FIRESTORE_EMULATOR_PORT}/v1/projects/demo-ziririt/databases/(default)/documents`;

export interface StoredDocument extends DocumentData {
  id: string;
  userId: string;
}

const signedInMembers: SignedInFirebase[] = [];

afterAll(async () => {
  await Promise.all(signedInMembers.map((member) => member.dispose()));
});

// ----- Expectations -----

export const expectAllowed = async (request: Promise<unknown>): Promise<void> => {
  await request;
};

// Plain assert, because the shared `expect` of vitest reports a failed `rejects` on
// every test that runs at the same time.
export const expectRefused = async (request: Promise<unknown>): Promise<void> => {
  await assert.rejects(request, { code: /^(permission-denied|storage\/unauthorized)$/ });
};

// ----- Users -----

export const newProfile = (uid: string, overrides: DocumentData = {}): DocumentData => ({
  id: uid,
  username: uid.toLowerCase(),
  displayName: 'Rules Tester',
  displayNameLower: 'rules tester',
  interests: [],
  isPrivate: false,
  followersCount: 0,
  followingCount: 0,
  journeysCount: 0,
  stepsCount: 0,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

/** A profile can only be made together with the reservation of its username. */
export const writeProfile = (
  member: SignedInFirebase,
  overrides: DocumentData = {},
): Promise<void> => {
  const profile = newProfile(member.uid, overrides);
  const batch = writeBatch(member.db);
  batch.set(doc(member.db, 'users', member.uid), profile);
  batch.set(doc(member.db, 'usernames', profile.username), {
    userId: member.uid,
    createdAt: new Date(),
  });
  return batch.commit();
};

export const signInWithoutProfile = async (name: string): Promise<SignedInFirebase> => {
  const member = await signInNewUser(name);
  signedInMembers.push(member);
  return member;
};

export const signInMember = async (name: string): Promise<SignedInFirebase> => {
  const member = await signInWithoutProfile(name);
  await writeProfile(member);
  return member;
};

// ----- Journeys and posts -----

export const newJourney = (owner: SignedInFirebase, overrides: DocumentData = {}): StoredDocument => ({
  id: doc(collection(owner.db, 'journeys')).id,
  userId: owner.uid,
  title: 'Learn to Draw',
  titleLower: 'learn to draw',
  description: '',
  category: 'creativity',
  isPrivate: false,
  stepsCount: 0,
  lastStepAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

export const createJourney = async (
  owner: SignedInFirebase,
  overrides: DocumentData = {},
): Promise<StoredDocument> => {
  const journey = newJourney(owner, overrides);
  await setDoc(doc(owner.db, 'journeys', journey.id), journey);
  return journey;
};

export const newPost = (
  author: SignedInFirebase,
  journey: StoredDocument,
  overrides: DocumentData = {},
): StoredDocument => ({
  id: doc(collection(author.db, 'posts')).id,
  userId: author.uid,
  journeyId: journey.id,
  journeyTitle: journey.title,
  journeyCategory: journey.category,
  isPrivate: journey.isPrivate,
  content: 'First sketch done',
  mediaFiles: [],
  hashtags: [],
  isMilestone: false,
  moment: null,
  likesCount: 0,
  commentsCount: 0,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

export const writePost = (author: SignedInFirebase, post: StoredDocument): Promise<void> =>
  setDoc(doc(author.db, 'posts', post.id), post);

export const createPost = async (
  author: SignedInFirebase,
  overrides: DocumentData = {},
): Promise<StoredDocument> => {
  const journey = await createJourney(author, { isPrivate: overrides.isPrivate ?? false });
  const post = newPost(author, journey, overrides);
  await writePost(author, post);
  return post;
};

// ----- Likes and comments -----

export const newLike = (likerId: string, postId: string): DocumentData => ({
  userId: likerId,
  postId,
  postType: 'progress_post',
  createdAt: new Date(),
});

export const likePost = (liker: SignedInFirebase, postId: string, countChange = 1): Promise<void> => {
  const batch = writeBatch(liker.db);
  batch.set(doc(liker.db, 'posts', postId, 'likes', liker.uid), newLike(liker.uid, postId));
  batch.update(doc(liker.db, 'posts', postId), { likesCount: increment(countChange) });
  return batch.commit();
};

export const unlikePost = (liker: SignedInFirebase, postId: string, countChange = -1): Promise<void> => {
  const batch = writeBatch(liker.db);
  batch.delete(doc(liker.db, 'posts', postId, 'likes', liker.uid));
  batch.update(doc(liker.db, 'posts', postId), { likesCount: increment(countChange) });
  return batch.commit();
};

export const newComment = (
  author: SignedInFirebase,
  postId: string,
  overrides: DocumentData = {},
): StoredDocument => ({
  id: doc(collection(author.db, 'posts', postId, 'comments')).id,
  userId: author.uid,
  postId,
  postType: 'progress_post',
  content: 'Looks great',
  mediaFiles: [],
  hashtags: [],
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

export const addComment = async (
  author: SignedInFirebase,
  postId: string,
  overrides: DocumentData = {},
): Promise<StoredDocument> => {
  const comment = newComment(author, postId, overrides);
  const batch = writeBatch(author.db);
  batch.set(doc(author.db, 'posts', postId, 'comments', comment.id), comment);
  batch.update(doc(author.db, 'posts', postId), { commentsCount: increment(1) });
  await batch.commit();
  return comment;
};

export const deleteComment = (
  remover: SignedInFirebase,
  postId: string,
  commentId: string,
): Promise<void> => {
  const batch = writeBatch(remover.db);
  batch.delete(doc(remover.db, 'posts', postId, 'comments', commentId));
  batch.update(doc(remover.db, 'posts', postId), { commentsCount: increment(-1) });
  return batch.commit();
};

// ----- Follows -----

export interface FollowCountChanges {
  followingCount: number;
  followersCount: number;
}

const followDoc = (db: Firestore, followerId: string, followingId: string) =>
  doc(db, 'follows', `${followerId}_${followingId}`);

export const followMember = (
  follower: SignedInFirebase,
  followingId: string,
  changes: FollowCountChanges = { followingCount: 1, followersCount: 1 },
): Promise<void> => {
  const batch = writeBatch(follower.db);
  batch.set(followDoc(follower.db, follower.uid, followingId), {
    followerId: follower.uid,
    followingId,
    createdAt: new Date(),
  });
  batch.update(doc(follower.db, 'users', follower.uid), {
    followingCount: increment(changes.followingCount),
  });
  batch.update(doc(follower.db, 'users', followingId), {
    followersCount: increment(changes.followersCount),
  });
  return batch.commit();
};

export const unfollowMember = (
  follower: SignedInFirebase,
  followingId: string,
  changes: FollowCountChanges = { followingCount: -1, followersCount: -1 },
): Promise<void> => {
  const batch = writeBatch(follower.db);
  batch.delete(followDoc(follower.db, follower.uid, followingId));
  batch.update(doc(follower.db, 'users', follower.uid), {
    followingCount: increment(changes.followingCount),
  });
  batch.update(doc(follower.db, 'users', followingId), {
    followersCount: increment(changes.followersCount),
  });
  return batch.commit();
};

// ----- Documents from before today's rules -----

/**
 * Change a document past the rules, with the emulator's admin token, to get the
 * old shapes the rules no longer let anyone write. Fields set to null are removed.
 */
export const patchAsAdmin = async (
  documentPath: string,
  changes: Record<string, string | null>,
): Promise<void> => {
  const fieldNames = Object.keys(changes);
  const updateMask = fieldNames.map((name) => `updateMask.fieldPaths=${name}`).join('&');
  const fields = Object.fromEntries(
    fieldNames
      .filter((name) => changes[name] !== null)
      .map((name) => [name, { stringValue: changes[name] }]),
  );

  const response = await fetch(`${ADMIN_DOCUMENTS_URL}/${documentPath}?${updateMask}`, {
    method: 'PATCH',
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields }),
  });

  if (!response.ok) {
    throw new Error(`Could not patch ${documentPath}: ${await response.text()}`);
  }
};
