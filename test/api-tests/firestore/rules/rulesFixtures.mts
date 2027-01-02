import assert from 'node:assert/strict';
import {
  collection,
  doc,
  increment,
  setDoc,
  setLogLevel,
  writeBatch,
  type DocumentData,
  type DocumentReference,
  type Firestore,
} from 'firebase/firestore';
import { afterAll } from 'vitest';
import { signInNewUser, type SignedInFirebase } from '../support/signedInFirebase.mts';

// Refused requests are expected here; without this the SDK logs each of them.
setLogLevel('silent');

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
  await assert.rejects(request, {
    code: /^(permission-denied|storage\/unauthorized)$/,
    // Rules that need too many expressions refuse everything, so that proves nothing.
    message: /^(?![^]*maximum of 1000 expressions)/,
  });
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

/** A profile can only be deleted together with the reservation of its username. */
export const deleteProfile = (member: SignedInFirebase): Promise<void> => {
  const batch = writeBatch(member.db);
  batch.delete(doc(member.db, 'users', member.uid));
  batch.delete(doc(member.db, 'usernames', newProfile(member.uid).username));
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
  community: null,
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
  journeyCommunity: journey.community,
  isPrivate: journey.isPrivate,
  isStepPrivate: false,
  content: 'First sketch done',
  mediaFiles: [],
  hashtags: [],
  isMilestone: false,
  moment: null,
  likesCount: 0,
  commentsCount: 0,
  happenedAt: new Date(),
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

/** A step its author keeps to themselves, in a journey that everyone can read. */
export const createPrivateStep = async (
  author: SignedInFirebase,
  overrides: DocumentData = {},
): Promise<StoredDocument> => {
  const journey = await createJourney(author);
  const post = newPost(author, journey, { isPrivate: true, isStepPrivate: true, ...overrides });
  await writePost(author, post);
  return post;
};

// ----- Quotes -----

export const quoteOf = (author: SignedInFirebase, stepId = 'quoted-step'): DocumentData => ({
  stepId,
  authorId: author.uid,
  authorUsername: 'quoted',
  excerpt: 'My own words',
});

/** Everything a post keeps of the step that inspired it. */
export const inspirationFrom = (author: SignedInFirebase, stepId?: string): DocumentData => {
  const inspiredBy = quoteOf(author, stepId);
  return { inspiredFromPostId: inspiredBy.stepId, inspiredBy };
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

// ----- Saved steps, reports and blocks -----

export const savedStepRef = (member: SignedInFirebase, stepId: string): DocumentReference =>
  doc(member.db, 'users', member.uid, 'savedSteps', stepId);

export const saveStep = (member: SignedInFirebase, stepId: string): Promise<void> =>
  setDoc(savedStepRef(member, stepId), { stepId, createdAt: new Date() });

export const reportId = (reporter: SignedInFirebase, post: StoredDocument): string =>
  `${reporter.uid}_${post.id}`;

export const writeReport = (
  reporter: SignedInFirebase,
  post: StoredDocument,
  overrides: DocumentData = {},
  documentId = reportId(reporter, post),
): Promise<void> =>
  setDoc(doc(reporter.db, 'reports', documentId), {
    id: documentId,
    reporterId: reporter.uid,
    stepId: post.id,
    reportedUserId: post.userId,
    reason: 'spam',
    createdAt: new Date(),
    ...overrides,
  });

export const blockRef = (
  caller: SignedInFirebase,
  blockerId: string,
  blockedId: string,
): DocumentReference => doc(caller.db, 'blocks', `${blockerId}_${blockedId}`);

export const writeBlock = (
  blocker: SignedInFirebase,
  blockedId: string,
  overrides: DocumentData = {},
): Promise<void> =>
  setDoc(blockRef(blocker, blocker.uid, blockedId), {
    blockerId: blocker.uid,
    blockedId,
    createdAt: new Date(),
    ...overrides,
  });

// ----- Follows -----

interface FollowCountChanges {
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
