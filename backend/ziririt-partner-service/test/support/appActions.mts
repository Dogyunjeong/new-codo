import { randomUUID } from 'node:crypto';
import type { ProgressPost } from '@base/shared-types';
import { FieldValue, type Transaction } from 'firebase-admin/firestore';
import { createPost, getTestDb } from './emulator.mts';

// What people do in the Ziririt app. It stores the same documents, and each action fails where
// firestore.rules refuse it: on a post that is private or gone, or for a missing profile.

const requireDocument = async (
  transaction: Transaction,
  path: string,
  isAllowed: (data: FirebaseFirestore.DocumentData) => boolean = () => true,
) => {
  const document = await transaction.get(getTestDb().doc(path));

  if (!document.exists || !isAllowed(document.data()!)) {
    throw new Error(`The rules refuse ${path}`);
  }

  return document;
};

const requirePublicPost = (transaction: Transaction, postId: string) =>
  requireDocument(transaction, `posts/${postId}`, ({ isPrivate }) => isPrivate === false);

export const likeInApp = (userId: string, postId: string): Promise<void> =>
  getTestDb().runTransaction(async (transaction) => {
    const post = await requirePublicPost(transaction, postId);
    const likeRef = post.ref.collection('likes').doc(userId);
    const like = await transaction.get(likeRef);

    if (like.exists) {
      return;
    }

    transaction.create(likeRef, {
      userId,
      postId,
      postType: 'progress_post',
      createdAt: new Date(),
    });
    transaction.update(post.ref, { likesCount: FieldValue.increment(1) });
  });

export const commentInApp = (userId: string, postId: string, content: string): Promise<void> =>
  getTestDb().runTransaction(async (transaction) => {
    const post = await requirePublicPost(transaction, postId);
    const commentRef = post.ref.collection('comments').doc();
    const now = new Date();

    transaction.create(commentRef, {
      id: commentRef.id,
      userId,
      postId,
      postType: 'progress_post',
      content,
      mediaFiles: [],
      hashtags: [],
      createdAt: now,
      updatedAt: now,
    });
    transaction.update(post.ref, { commentsCount: FieldValue.increment(1) });
  });

export const followInApp = (followerId: string, followingId: string): Promise<void> =>
  getTestDb().runTransaction(async (transaction) => {
    const follower = await requireDocument(transaction, `users/${followerId}`);
    const followed = await requireDocument(transaction, `users/${followingId}`);
    const followRef = getTestDb().doc(`follows/${followerId}_${followingId}`);
    const follow = await transaction.get(followRef);

    if (follow.exists) {
      return;
    }

    transaction.create(followRef, { followerId, followingId, createdAt: new Date() });
    transaction.update(follower.ref, { followingCount: FieldValue.increment(1) });
    transaction.update(followed.ref, { followersCount: FieldValue.increment(1) });
  });

/**
 * Adds a quote of a public post to a step. The app looks the quoted post up first. Only the
 * quote is taken out again when that is deleted: `inspiredFromPostId` stays, in the app too.
 */
export const quoteInApp = (quotingPostId: string, quotedPostId: string): Promise<void> =>
  getTestDb().runTransaction(async (transaction) => {
    const quotedPost = await requirePublicPost(transaction, quotedPostId);
    const author = await requireDocument(transaction, `users/${quotedPost.get('userId')}`);

    transaction.update(getTestDb().doc(`posts/${quotingPostId}`), {
      inspiredFromPostId: quotedPostId,
      inspiredBy: {
        stepId: quotedPostId,
        authorId: author.id,
        authorUsername: author.get('username'),
        excerpt: quotedPost.get('content'),
      },
    });
  });

/** A public step that was shared in Ziririt itself. */
export const createZiriritPost = (overrides: Partial<ProgressPost> = {}): Promise<ProgressPost> =>
  createPost({
    userId: `ziririt${randomUUID().replaceAll('-', '').slice(0, 20)}`,
    source: undefined,
    learningLanguage: undefined,
    ...overrides,
  });
