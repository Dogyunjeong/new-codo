import {
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { describe, expect, it } from 'vitest';
import { patchAsAdmin } from '../support/adminAccess.mts';
import {
  addComment,
  createPost,
  deleteComment,
  expectAllowed,
  expectRefused,
  likePost,
  newComment,
  newLike,
  signInMember,
  unlikePost,
} from './rulesFixtures.mts';

describe.concurrent('likes', () => {
  it('lets a reader and the owner like and unlike with the count', async () => {
    const [owner, fan] = await Promise.all([signInMember('owner'), signInMember('fan')]);
    const post = await createPost(owner);

    await expectAllowed(getDoc(doc(fan.db, 'posts', post.id, 'likes', fan.uid)));
    await expectAllowed(likePost(fan, post.id));
    await expectAllowed(likePost(owner, post.id));
    await expectAllowed(getDocs(collection(fan.db, 'posts', post.id, 'likes')));
    await expectAllowed(unlikePost(fan, post.id));
    await expectAllowed(unlikePost(owner, post.id));

    const snapshot = await getDoc(doc(owner.db, 'posts', post.id));
    expect(snapshot.data()?.likesCount).toBe(0);
  });

  it('refuses a like count without a real like, also from the owner', async () => {
    const [owner, fan] = await Promise.all([signInMember('owner'), signInMember('fan')]);
    const post = await createPost(owner);
    const changeCount = (member: typeof fan, change: number) =>
      updateDoc(doc(member.db, 'posts', post.id), { likesCount: increment(change) });

    await expectRefused(changeCount(fan, 1));
    await expectRefused(changeCount(owner, 1));
    await likePost(fan, post.id);
    await expectRefused(changeCount(fan, 1));
    await expectRefused(changeCount(fan, -1));
    await expectRefused(changeCount(owner, -1));
  });

  it('refuses a like or unlike whose count does not match', async () => {
    const [owner, fan] = await Promise.all([signInMember('owner'), signInMember('fan')]);
    const post = await createPost(owner);
    const fanLike = doc(fan.db, 'posts', post.id, 'likes', fan.uid);

    await expectRefused(likePost(fan, post.id, 2));
    await expectRefused(setDoc(fanLike, newLike(fan.uid, post.id)));
    await likePost(fan, post.id);
    await expectRefused(likePost(fan, post.id));
    await expectRefused(deleteDoc(fanLike));
    await expectRefused(unlikePost(fan, post.id, 1));
  });

  it('refuses a like in the name of someone else', async () => {
    const [owner, fan] = await Promise.all([signInMember('owner'), signInMember('fan')]);
    const post = await createPost(owner);
    const batch = writeBatch(fan.db);
    batch.set(doc(fan.db, 'posts', post.id, 'likes', owner.uid), newLike(owner.uid, post.id));
    batch.update(doc(fan.db, 'posts', post.id), { likesCount: increment(1) });

    await expectRefused(batch.commit());
  });

  it('lists only the likes of the caller across posts', async () => {
    const [owner, fan] = await Promise.all([signInMember('owner'), signInMember('fan')]);
    const post = await createPost(owner);
    await likePost(fan, post.id);
    const allLikes = collectionGroup(fan.db, 'likes');
    const isMine = where('userId', '==', fan.uid);

    const ownLikes = await getDocs(query(allLikes, isMine));
    expect(ownLikes.docs.map((like) => like.data().postId)).toEqual([post.id]);
    await expectAllowed(getDocs(query(allLikes, isMine, where('postId', 'in', [post.id, 'another-post']))));
    await expectRefused(getDocs(query(allLikes, where('userId', '==', owner.uid))));
    await expectRefused(getDocs(allLikes));
  });
});

describe.concurrent('comments', () => {
  it('lets a reader comment and edit, and lets author and post owner delete', async () => {
    const [owner, fan] = await Promise.all([signInMember('owner'), signInMember('fan')]);
    const post = await createPost(owner);
    const first = await addComment(fan, post.id, { content: 'x'.repeat(500) });
    const second = await addComment(fan, post.id, { parentCommentId: first.id });
    const fanComment = doc(fan.db, 'posts', post.id, 'comments', first.id);

    await expectAllowed(updateDoc(fanComment, { content: 'Edited', updatedAt: new Date() }));
    await expectAllowed(
      getDocs(query(collection(owner.db, 'posts', post.id, 'comments'), orderBy('createdAt', 'asc'))),
    );
    await expectAllowed(deleteComment(fan, post.id, first.id));
    await expectAllowed(deleteComment(owner, post.id, second.id));
  });

  it('refuses invalid or forged comments, and changes by other people', async () => {
    const [owner, fan, stranger] = await Promise.all([
      signInMember('owner'),
      signInMember('fan'),
      signInMember('stranger'),
    ]);
    const post = await createPost(owner);
    const comment = await addComment(fan, post.id);
    const commentAs = (member: typeof fan) => doc(member.db, 'posts', post.id, 'comments', comment.id);

    await expectRefused(addComment(fan, post.id, { content: 'x'.repeat(501) }));
    await expectRefused(addComment(fan, post.id, { userId: owner.uid }));
    await expectRefused(updateDoc(commentAs(fan), { content: 'x'.repeat(501) }));
    await expectRefused(updateDoc(commentAs(fan), { userId: stranger.uid }));
    await expectRefused(updateDoc(commentAs(owner), { content: 'Words in your mouth' }));
    await expectRefused(updateDoc(commentAs(stranger), { content: 'Hacked' }));
    await expectRefused(deleteComment(stranger, post.id, comment.id));
  });

  it('limits commentsCount to one at a time and never below 0', async () => {
    const [owner, fan] = await Promise.all([signInMember('owner'), signInMember('fan')]);
    const post = await createPost(owner);
    const changeCount = (member: typeof fan, change: number) =>
      updateDoc(doc(member.db, 'posts', post.id), { commentsCount: increment(change) });

    await expectRefused(changeCount(fan, 2));
    await expectRefused(changeCount(fan, -1));
    await expectRefused(changeCount(owner, 5));
    await expectRefused(changeCount(owner, -1));
  });
});

describe.concurrent('counts lower than the real number', () => {
  it('lets a fan remove a like and a comment while the count stays 0', async () => {
    const [owner, fan] = await Promise.all([signInMember('owner'), signInMember('fan')]);
    const post = await createPost(owner);
    await likePost(fan, post.id);
    const comment = await addComment(fan, post.id);
    await patchAsAdmin(`posts/${post.id}`, { likesCount: null, commentsCount: null });
    const fanPost = doc(fan.db, 'posts', post.id);

    const removingLike = writeBatch(fan.db);
    removingLike.delete(doc(fanPost, 'likes', fan.uid));
    removingLike.update(fanPost, { likesCount: 0 });
    await expectAllowed(removingLike.commit());

    const removingComment = writeBatch(fan.db);
    removingComment.delete(doc(fanPost, 'comments', comment.id));
    removingComment.update(fanPost, { commentsCount: 0 });
    await expectAllowed(removingComment.commit());
  });
});

describe.concurrent('reactions of private and deleted posts', () => {
  it('hides them from everyone but the owner', async () => {
    const [owner, visitor] = await Promise.all([signInMember('owner'), signInMember('visitor')]);
    const post = await createPost(owner, { isPrivate: true });
    await expectAllowed(likePost(owner, post.id));
    const comment = await addComment(owner, post.id);

    await expectAllowed(getDocs(collection(owner.db, 'posts', post.id, 'comments')));
    await expectAllowed(getDocs(collection(owner.db, 'posts', post.id, 'likes')));
    await expectRefused(getDocs(collection(visitor.db, 'posts', post.id, 'comments')));
    await expectRefused(getDocs(collection(visitor.db, 'posts', post.id, 'likes')));
    await expectRefused(getDoc(doc(visitor.db, 'posts', post.id, 'comments', comment.id)));
    await expectRefused(getDoc(doc(visitor.db, 'posts', post.id, 'likes', owner.uid)));
    await expectRefused(likePost(visitor, post.id));
    await expectRefused(addComment(visitor, post.id));
    await expectRefused(updateDoc(doc(visitor.db, 'posts', post.id), { commentsCount: increment(1) }));
  });

  it('lets a fan take back a like after the post became private', async () => {
    const [owner, fan] = await Promise.all([signInMember('owner'), signInMember('fan')]);
    const post = await createPost(owner);
    await likePost(fan, post.id);
    await updateDoc(doc(owner.db, 'posts', post.id), { isPrivate: true });

    await expectAllowed(unlikePost(fan, post.id));
  });

  it('lets the post owner clear comments and likes of others before deleting the post', async () => {
    const [owner, fan] = await Promise.all([signInMember('owner'), signInMember('fan')]);
    const post = await createPost(owner);
    await likePost(fan, post.id);
    const comments = await Promise.all([addComment(fan, post.id), addComment(owner, post.id)]);
    const clearing = writeBatch(owner.db);
    comments.forEach((comment) => clearing.delete(doc(owner.db, 'posts', post.id, 'comments', comment.id)));
    clearing.delete(doc(owner.db, 'posts', post.id, 'likes', fan.uid));

    await expectAllowed(clearing.commit());
    await expectAllowed(deleteDoc(doc(owner.db, 'posts', post.id)));
  });

  it('keeps what is left of a deleted post unreadable, but removable by its author', async () => {
    const [owner, fan] = await Promise.all([signInMember('owner'), signInMember('fan')]);
    const post = await createPost(owner);
    await likePost(fan, post.id);
    const comment = await addComment(fan, post.id);
    await deleteDoc(doc(owner.db, 'posts', post.id));
    const leftComment = doc(fan.db, 'posts', post.id, 'comments', comment.id);
    const leftLike = doc(fan.db, 'posts', post.id, 'likes', fan.uid);

    await expectRefused(getDoc(leftComment));
    await expectRefused(getDoc(leftLike));
    await expectRefused(setDoc(doc(collection(fan.db, 'posts', post.id, 'comments')), newComment(fan, post.id)));
    await expectAllowed(deleteDoc(leftComment));
    await expectAllowed(deleteDoc(leftLike));
  });
});
