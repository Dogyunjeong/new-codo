import { getAuth, signOut } from 'firebase/auth';
import {
  collection,
  collectionGroup,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { describe, expect, it } from 'vitest';
import { patchAsAdmin } from '../support/adminAccess.mts';
import type { SignedInFirebase } from '../support/signedInFirebase.mts';
import {
  addComment,
  blockRef,
  createJourney,
  createPost,
  deleteComment,
  deleteProfile,
  expectAllowed,
  expectRefused,
  followMember,
  likePost,
  newPost,
  newProfile,
  savedStepRef,
  saveStep,
  signInMember,
  unlikePost,
  writeBlock,
  writePost,
  writeProfile,
  writeReport,
  type StoredDocument,
} from './rulesFixtures.mts';

const signInMembers = (...names: string[]): Promise<SignedInFirebase[]> =>
  Promise.all(names.map(signInMember));

const hidePost = (owner: SignedInFirebase, postId: string): Promise<void> =>
  updateDoc(doc(owner.db, 'posts', postId), { isPrivate: true });

const readCommentsCount = async (owner: SignedInFirebase, postId: string): Promise<number> =>
  (await getDoc(doc(owner.db, 'posts', postId))).data()?.commentsCount;

// ----- Comments on posts that became private -----

interface HiddenCommentRemoval {
  /** The comment that the private account names. Null when it names none. */
  named: StoredDocument | null;
  deleted: StoredDocument[];
  countedPostId: string;
  changes?: DocumentData;
}

const removeHiddenComment = (
  member: SignedInFirebase,
  { named, deleted, countedPostId, changes = {} }: HiddenCommentRemoval,
): Promise<void> => {
  const batch = writeBatch(member.db);

  if (named) {
    const accountRef = doc(member.db, 'users', member.uid, 'private', 'account');
    batch.set(accountRef, { deletedCommentId: named.id }, { merge: true });
  }

  deleted.forEach(({ postId, id }) =>
    batch.delete(doc(member.db, 'posts', postId, 'comments', id)),
  );
  batch.update(doc(member.db, 'posts', countedPostId), {
    commentsCount: increment(-1),
    ...changes,
  });

  return batch.commit();
};

describe.concurrent('comments on a post that became private', () => {
  it('lets their author take each back together with one count', async () => {
    const [owner, fan] = await signInMembers('owner', 'fan');
    const post = await createPost(owner);
    const first = await addComment(fan, post.id);
    const second = await addComment(fan, post.id);
    await addComment(owner, post.id);
    await hidePost(owner, post.id);

    await expectAllowed(
      removeHiddenComment(fan, { named: first, deleted: [first], countedPostId: post.id }),
    );
    expect(await readCommentsCount(owner, post.id)).toBe(2);

    // A count that is too low stays 0.
    await patchAsAdmin(`posts/${post.id}`, { commentsCount: 0 });
    const removal = { named: second, deleted: [second], countedPostId: post.id };
    await expectRefused(removeHiddenComment(fan, removal));
    await expectAllowed(removeHiddenComment(fan, { ...removal, changes: { commentsCount: 0 } }));
    expect(await readCommentsCount(owner, post.id)).toBe(0);
  });

  it('refuses every other change of the count', async () => {
    const [owner, fan] = await signInMembers('owner', 'fan');
    const [post, otherPost] = await Promise.all([createPost(owner), createPost(owner)]);
    const goneComment = await addComment(fan, post.id);
    await deleteComment(fan, post.id, goneComment.id);
    const comment = await addComment(fan, post.id);
    const keptComment = await addComment(fan, post.id);
    const ownersComment = await addComment(owner, post.id);
    await addComment(owner, otherPost.id);
    await Promise.all([hidePost(owner, post.id), hidePost(owner, otherPost.id)]);

    const removal = { named: comment, deleted: [comment], countedPostId: post.id };
    const refusedRemovals: Partial<HiddenCommentRemoval>[] = [
      { named: null },
      { deleted: [] },
      { named: goneComment, deleted: [] },
      { named: goneComment },
      { named: keptComment },
      { named: ownersComment, deleted: [] },
      { named: ownersComment, deleted: [ownersComment] },
      { countedPostId: otherPost.id },
      { changes: { commentsCount: increment(-2) } },
      { changes: { commentsCount: increment(1) } },
      { changes: { commentsCount: 0 } },
      { changes: { commentsCount: deleteField() } },
      { changes: { likesCount: 0, content: 'Hacked' } },
      { changes: { isPrivate: false } },
    ];
    await Promise.all(
      refusedRemovals.map((change) =>
        expectRefused(removeHiddenComment(fan, { ...removal, ...change })),
      ),
    );
    expect(await readCommentsCount(owner, post.id)).toBe(3);
    expect(await readCommentsCount(owner, otherPost.id)).toBe(1);
  });

  it('refuses to lower the count twice for one comment', async () => {
    const [owner, fan] = await signInMembers('owner', 'fan');
    const post = await createPost(owner);
    const comment = await addComment(fan, post.id);
    await addComment(owner, post.id);
    await hidePost(owner, post.id);
    const fanPost = doc(fan.db, 'posts', post.id);

    const batch = writeBatch(fan.db);
    batch.set(doc(fan.db, 'users', fan.uid, 'private', 'account'), {
      deletedCommentId: comment.id,
    });
    batch.delete(doc(fanPost, 'comments', comment.id));
    batch.update(fanPost, { commentsCount: increment(-1) });
    batch.update(fanPost, { commentsCount: increment(-1) });
    await expectRefused(batch.commit());

    const removal = { named: comment, deleted: [comment], countedPostId: post.id };
    await expectAllowed(removeHiddenComment(fan, removal));
    await expectRefused(removeHiddenComment(fan, { ...removal, deleted: [] }));
    expect(await readCommentsCount(owner, post.id)).toBe(1);
  });
});

describe.concurrent('comments across all posts', () => {
  it('lists only those of the caller, also under private and deleted posts', async () => {
    const [owner, fan] = await signInMembers('owner', 'fan');
    const posts = await Promise.all([createPost(owner), createPost(owner), createPost(owner)]);
    const comments = await Promise.all(posts.map((post) => addComment(fan, post.id)));
    await addComment(owner, posts[0].id);
    await hidePost(owner, posts[1].id);
    await deleteDoc(doc(owner.db, 'posts', posts[2].id));
    const allComments = collectionGroup(fan.db, 'comments');

    const ownComments = await getDocs(query(allComments, where('userId', '==', fan.uid)));
    expect(ownComments.docs.map(({ id }) => id).sort()).toEqual(
      comments.map(({ id }) => id).sort(),
    );

    await expectRefused(getDocs(allComments));
    await expectRefused(getDocs(query(allComments, where('userId', '==', owner.uid))));
    await expectRefused(getDocs(query(allComments, where('userId', 'in', [fan.uid, owner.uid]))));
    await expectRefused(getDocs(query(allComments, where('postId', '==', posts[0].id))));
    await expectRefused(getDocs(collection(fan.db, 'posts', posts[1].id, 'comments')));

    // The clean-up after a test cannot find what is left of a deleted post.
    await expectAllowed(deleteDoc(doc(fan.db, 'posts', posts[2].id, 'comments', comments[2].id)));
  });
});

// ----- Quotes -----

const quoteOf = (quotedMember: SignedInFirebase): DocumentData => ({
  stepId: 'quoted-step',
  authorId: quotedMember.uid,
  authorUsername: 'quoted',
  excerpt: 'My own words',
});

const createQuotingPost = (
  author: SignedInFirebase,
  quotedMember: SignedInFirebase,
  overrides: DocumentData = {},
): Promise<StoredDocument> =>
  createPost(author, {
    inspiredFromPostId: 'quoted-step',
    inspiredBy: quoteOf(quotedMember),
    ...overrides,
  });

const updateAs = (
  member: SignedInFirebase,
  post: StoredDocument,
  changes: DocumentData,
): Promise<void> => updateDoc(doc(member.db, 'posts', post.id), changes);

const removedQuote = { inspiredBy: deleteField() };

describe.concurrent('a quote in the post of somebody else', () => {
  it('can be found and removed by the quoted person', async () => {
    const [author, quoted] = await signInMembers('author', 'quoted');
    const post = await createQuotingPost(author, quoted);
    const posts = collection(quoted.db, 'posts');
    const isQuotingMe = where('inspiredBy.authorId', '==', quoted.uid);

    const quotingPosts = await getDocs(query(posts, isQuotingMe, where('isPrivate', '==', false)));
    expect(quotingPosts.docs.map(({ id }) => id)).toEqual([post.id]);
    await expectRefused(getDocs(query(posts, isQuotingMe)));
    await expectRefused(getDocs(query(posts, isQuotingMe, where('isPrivate', '==', true))));

    await expectAllowed(updateAs(quoted, post, removedQuote));
    const { inspiredBy: _removedQuote, ...postWithoutQuote } = post;
    const storedPost = (await getDoc(doc(author.db, 'posts', post.id))).data();
    expect(storedPost).toEqual({
      ...postWithoutQuote,
      createdAt: storedPost?.createdAt,
      updatedAt: storedPost?.updatedAt,
    });
  });

  it('cannot be changed by the quoted person, nor anything next to it', async () => {
    const [author, quoted] = await signInMembers('author', 'quoted');
    const post = await createQuotingPost(author, quoted);

    const refusedChanges: DocumentData[] = [
      { inspiredBy: null },
      { inspiredBy: {} },
      { inspiredBy: { ...quoteOf(quoted), excerpt: 'Words in your mouth' } },
      { 'inspiredBy.excerpt': deleteField() },
      { 'inspiredBy.authorId': deleteField() },
      { ...removedQuote, content: 'Hacked' },
      { ...removedQuote, inspiredFromPostId: deleteField() },
      { ...removedQuote, commentsCount: increment(1) },
      { ...removedQuote, updatedAt: 0 },
      { inspiredFromPostId: deleteField() },
    ];
    await Promise.all(
      refusedChanges.map((changes) => expectRefused(updateAs(quoted, post, changes))),
    );
    await expectRefused(deleteDoc(doc(quoted.db, 'posts', post.id)));
  });

  it('cannot be removed by other people, or without reading the post', async () => {
    const [author, quoted, stranger] = await signInMembers('author', 'quoted', 'stranger');
    const post = await createQuotingPost(author, quoted);
    const hiddenPost = await createQuotingPost(author, quoted, { isPrivate: true });
    const { authorId: _missingAuthorId, ...oldQuote } = quoteOf(quoted);
    const oldPost = await createQuotingPost(author, quoted, { inspiredBy: oldQuote });
    const postWithoutQuote = await createPost(author);

    await expectRefused(updateAs(stranger, post, removedQuote));
    await expectRefused(updateAs(stranger, post, { inspiredBy: quoteOf(stranger) }));
    await expectRefused(updateAs(stranger, post, { 'inspiredBy.authorId': stranger.uid }));
    await expectRefused(updateAs(quoted, hiddenPost, removedQuote));
    await expectRefused(updateAs(quoted, oldPost, removedQuote));
    await expectRefused(updateAs(quoted, postWithoutQuote, { inspiredBy: quoteOf(quoted) }));
  });
});

// ----- Other devices, which stay signed in for up to an hour -----

type Create = (
  member: SignedInFirebase,
  post: StoredDocument,
  ownJourney: StoredDocument,
) => Promise<unknown>;

const creations: [string, Create][] = [
  ['a journey', (member) => createJourney(member)],
  ['a step', (member, _post, ownJourney) => writePost(member, newPost(member, ownJourney))],
  ['a comment', (member, post) => addComment(member, post.id)],
  ['a like', (member, post) => likePost(member, post.id)],
  ['a saved step', (member, post) => saveStep(member, post.id)],
  ['a follow', (member, post) => followMember(member, post.userId)],
  ['a block', (member, post) => writeBlock(member, post.userId)],
  ['a report', (member, post) => writeReport(member, post)],
];

describe.concurrent('someone whose profile was deleted', () => {
  it.each(creations)('cannot create %s', async (_name, create) => {
    const [owner, leaver] = await signInMembers('owner', 'leaver');
    const [post, ownJourney] = await Promise.all([createPost(owner), createJourney(leaver)]);

    await deleteProfile(leaver);
    await expectRefused(create(leaver, post, ownJourney));
    // Nothing else was wrong with it.
    await writeProfile(leaver);
    await expectAllowed(create(leaver, post, ownJourney));
  });

  it('cannot create anything in the write that deletes the profile either', async () => {
    const leaver = await signInMember('leaver');
    const batch = writeBatch(leaver.db);
    batch.delete(doc(leaver.db, 'users', leaver.uid));
    batch.delete(doc(leaver.db, 'usernames', newProfile(leaver.uid).username));
    batch.set(savedStepRef(leaver, 'step'), { stepId: 'step' });

    await expectRefused(batch.commit());
  });

  it('can still delete what is left, and mark the deletion', async () => {
    const [owner, leaver] = await signInMembers('owner', 'leaver');
    const [post, ownPost] = await Promise.all([createPost(owner), createPost(leaver)]);
    const comment = await addComment(leaver, post.id);
    await likePost(leaver, post.id);
    await saveStep(leaver, post.id);
    await followMember(leaver, owner.uid);
    await writeBlock(leaver, owner.uid);
    await deleteProfile(leaver);

    const endOfFollow = writeBatch(leaver.db);
    endOfFollow.delete(doc(leaver.db, 'follows', `${leaver.uid}_${owner.uid}`));
    endOfFollow.update(doc(leaver.db, 'users', owner.uid), { followersCount: increment(-1) });

    await expectAllowed(deleteComment(leaver, post.id, comment.id));
    await expectAllowed(unlikePost(leaver, post.id));
    await expectAllowed(endOfFollow.commit());
    await expectAllowed(deleteDoc(savedStepRef(leaver, post.id)));
    await expectAllowed(deleteDoc(blockRef(leaver, leaver.uid, owner.uid)));
    await expectAllowed(deleteDoc(doc(leaver.db, 'posts', ownPost.id)));
    await expectAllowed(deleteDoc(doc(leaver.db, 'journeys', ownPost.journeyId)));

    const account = doc(leaver.db, 'users', leaver.uid, 'private', 'account');
    await expectAllowed(setDoc(account, { deletionStartedAt: new Date() }));
    await expectAllowed(deleteDoc(account));
  });
});

// ----- Without signing in -----

describe.concurrent('someone who signed out', () => {
  it('can do none of this any more', async () => {
    const [owner, leaver] = await signInMembers('owner', 'leaver');
    const post = await createPost(owner);
    const comment = await addComment(leaver, post.id);
    await hidePost(owner, post.id);
    const quotingPost = await createQuotingPost(owner, leaver);
    await signOut(getAuth(leaver.db.app));

    const allComments = collectionGroup(leaver.db, 'comments');
    await expectRefused(getDocs(query(allComments, where('userId', '==', leaver.uid))));
    const removal = { named: comment, deleted: [comment], countedPostId: post.id };
    await expectRefused(removeHiddenComment(leaver, removal));
    await expectRefused(removeHiddenComment(leaver, { ...removal, named: null, deleted: [] }));
    await expectRefused(updateAs(leaver, quotingPost, removedQuote));
    expect(await readCommentsCount(owner, post.id)).toBe(1);
  });
});
