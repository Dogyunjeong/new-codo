import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  type DocumentData,
} from 'firebase/firestore';
import { describe, it } from 'vitest';
import type { SignedInFirebase } from '../support/signedInFirebase.mts';
import {
  addComment,
  createPost,
  expectAllowed,
  expectRefused,
  followMember,
  likePost,
  signInMember,
  unlikePost,
  type StoredDocument,
} from './rulesFixtures.mts';

const signInMembers = (...names: string[]): Promise<SignedInFirebase[]> =>
  Promise.all(names.map(signInMember));

const reportId = (reporter: SignedInFirebase, post: StoredDocument): string =>
  `${reporter.uid}_${post.id}`;

const writeReport = (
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

const blockRef = (caller: SignedInFirebase, blockerId: string, blockedId: string) =>
  doc(caller.db, 'blocks', `${blockerId}_${blockedId}`);

const writeBlock = (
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

describe.concurrent('reports', () => {
  it('lets a reader report a step once, and read only that report', async () => {
    const [author, reporter, stranger] = await signInMembers('author', 'reporter', 'stranger');
    const post = await createPost(author);
    const reportAs = (member: SignedInFirebase) =>
      doc(member.db, 'reports', reportId(reporter, post));

    await expectAllowed(getDoc(reportAs(reporter)));
    await expectAllowed(writeReport(reporter, post));
    await expectAllowed(getDoc(reportAs(reporter)));

    await expectRefused(writeReport(reporter, post, { reason: 'violence' }));
    await expectRefused(updateDoc(reportAs(reporter), { reason: 'violence' }));
    await expectRefused(deleteDoc(reportAs(reporter)));
    await expectRefused(getDoc(reportAs(author)));
    await expectRefused(getDoc(reportAs(stranger)));
    await expectRefused(getDocs(collection(stranger.db, 'reports')));
    await expectRefused(
      getDocs(query(collection(author.db, 'reports'), where('reportedUserId', '==', author.uid))),
    );
  });

  it('refuses forged and invalid reports', async () => {
    const [author, reporter, stranger] = await signInMembers('author', 'reporter', 'stranger');
    const post = await createPost(author);
    const privatePost = await createPost(author, { isPrivate: true });
    const missingPost = { ...post, id: 'missing' };

    await expectRefused(writeReport(reporter, post, { reporterId: stranger.uid }));
    await expectRefused(
      writeReport(reporter, post, { reporterId: stranger.uid }, reportId(stranger, post)),
    );
    await expectRefused(writeReport(reporter, post, {}, 'second-report'));
    await expectRefused(writeReport(reporter, post, { id: 'other' }));
    await expectRefused(writeReport(reporter, post, { reportedUserId: stranger.uid }));
    await expectRefused(writeReport(reporter, post, { reason: 'boring' }));
    await expectRefused(writeReport(reporter, post, { createdAt: 'today' }));
    await expectRefused(writeReport(reporter, post, { note: 'extra' }));
    await expectRefused(writeReport(reporter, privatePost));
    await expectRefused(writeReport(reporter, missingPost));
    await expectRefused(writeReport(author, post));
  });
});

describe.concurrent('blocks', () => {
  it('shows a block to the two people only, and lets only the blocker end it', async () => {
    const [blocker, blocked, stranger] = await signInMembers('blocker', 'blocked', 'stranger');
    const blockAs = (member: SignedInFirebase) => blockRef(member, blocker.uid, blocked.uid);
    const listAs = (member: SignedInFirebase, field: string, uid: string) =>
      getDocs(query(collection(member.db, 'blocks'), where(field, '==', uid)));

    await expectAllowed(getDoc(blockAs(blocker)));
    await expectAllowed(writeBlock(blocker, blocked.uid));
    await expectAllowed(getDoc(blockAs(blocker)));
    await expectAllowed(getDoc(blockAs(blocked)));
    await expectAllowed(listAs(blocker, 'blockerId', blocker.uid));
    await expectAllowed(listAs(blocked, 'blockedId', blocked.uid));

    await expectRefused(getDoc(blockAs(stranger)));
    await expectRefused(listAs(stranger, 'blockerId', blocker.uid));
    await expectRefused(listAs(stranger, 'blockedId', blocked.uid));
    await expectRefused(getDocs(collection(blocker.db, 'blocks')));
    await expectRefused(updateDoc(blockAs(blocker), { createdAt: new Date() }));
    await expectRefused(deleteDoc(blockAs(blocked)));
    await expectRefused(deleteDoc(blockAs(stranger)));
    await expectAllowed(deleteDoc(blockAs(blocker)));
  });

  it('refuses forged and invalid blocks', async () => {
    const [blocker, blocked, stranger] = await signInMembers('blocker', 'blocked', 'stranger');
    const forgedBlock = { blockerId: stranger.uid, blockedId: blocked.uid, createdAt: new Date() };

    await expectRefused(setDoc(blockRef(blocker, stranger.uid, blocked.uid), forgedBlock));
    await expectRefused(writeBlock(blocker, blocked.uid, { blockerId: stranger.uid }));
    await expectRefused(writeBlock(blocker, blocked.uid, { blockedId: stranger.uid }));
    await expectRefused(writeBlock(blocker, blocker.uid));
    await expectRefused(writeBlock(blocker, blocked.uid, { createdAt: 'today' }));
    await expectRefused(writeBlock(blocker, blocked.uid, { note: 'extra' }));
  });

  it('refuses follows, likes and comments across a block, both ways', async () => {
    const [blocker, blocked] = await signInMembers('blocker', 'blocked');
    const [postOfBlocker, postOfBlocked] = await Promise.all([
      createPost(blocker),
      createPost(blocked),
    ]);
    await likePost(blocked, postOfBlocker.id);
    await writeBlock(blocker, blocked.uid);

    await expectRefused(followMember(blocker, blocked.uid));
    await expectRefused(followMember(blocked, blocker.uid));
    await expectRefused(likePost(blocker, postOfBlocked.id));
    await expectRefused(addComment(blocker, postOfBlocked.id));
    await expectRefused(addComment(blocked, postOfBlocker.id));
    // A like from before the block can be taken back, but not given again.
    await expectAllowed(unlikePost(blocked, postOfBlocker.id));
    await expectRefused(likePost(blocked, postOfBlocker.id));

    await deleteDoc(blockRef(blocker, blocker.uid, blocked.uid));
    await expectAllowed(followMember(blocked, blocker.uid));
    await expectAllowed(likePost(blocker, postOfBlocked.id));
    await expectAllowed(addComment(blocked, postOfBlocker.id));
  });

  it('refuses ending the follows of other people', async () => {
    const [follower, followed, stranger] = await signInMembers('follower', 'followed', 'stranger');
    await followMember(follower, followed.uid);

    await expectRefused(
      deleteDoc(doc(stranger.db, 'follows', `${follower.uid}_${followed.uid}`)),
    );
    await expectRefused(
      updateDoc(doc(stranger.db, 'users', follower.uid), { followingCount: 0 }),
    );
  });
});
