import type { DocumentData } from 'firebase-admin/firestore';
import { describe, expect, it } from 'vitest';
import { deleteLearner, deletePost } from '../src/deletion.mts';
import { createZiriritPost } from './support/appActions.mts';
import { createLearner, createPost, createZiriritUser, getTestDb } from './support/emulator.mts';
import {
  readDocument,
  readDocumentsWith,
  storeDocuments,
  type DocumentsByPath,
} from './support/storedDocuments.mts';

/** More than Firestore once took in a single transaction. */
const MANY = 520;

const storeMany = (toDocuments: (index: number) => DocumentsByPath): Promise<void> =>
  storeDocuments(
    Object.assign({}, ...Array.from({ length: MANY }, (_, index) => toDocuments(index))),
  );

const readMany = (toPath: (index: number) => string): Promise<(DocumentData | undefined)[]> =>
  Promise.all(Array.from({ length: MANY }, (_, index) => readDocument(toPath(index))));

describe('more documents than one transaction can change', () => {
  it('are all deleted with a post', async () => {
    const author = createLearner();
    const post = await createPost({ userId: author.learner.userId, likesCount: MANY });
    const quotingPost = await createZiriritPost();
    await storeMany((index) => ({
      [`posts/${post.id}/likes/reader${index}`]: { userId: `reader${index}`, postId: post.id },
      [`posts/${post.id}/comments/comment${index}`]: { userId: 'reader0', postId: post.id },
      [`posts/quoting${index}`]: {
        ...quotingPost,
        id: `quoting${index}`,
        inspiredBy: { stepId: post.id, authorId: post.userId },
      },
    }));

    await deletePost(author, post.id);
    expect(await readDocumentsWith([post.id])).toEqual({});
    const quotingPosts = await readMany((index) => `posts/quoting${index}`);
    expect(quotingPosts.every((stored) => stored?.content === quotingPost.content)).toBe(true);
  });

  it('are all deleted with a learner, and change each count once', async () => {
    const learner = createLearner();
    const { userId } = learner.learner;
    const friend = await createZiriritUser();
    const [ownPost, friendPost] = await Promise.all([
      createPost({ userId }),
      createZiriritPost({ userId: friend.id }),
    ]);
    await storeMany((index) => ({
      [`posts/own${index}`]: { ...ownPost, id: `own${index}`, journeyId: `journey${index}` },
      [`posts/own${index}/likes/${friend.id}`]: { userId: friend.id, postId: `own${index}` },
      [`journeys/journey${index}`]: { id: `journey${index}`, userId },
      [`posts/friend${index}`]: {
        ...friendPost,
        id: `friend${index}`,
        likesCount: 3,
        commentsCount: 5,
      },
      [`posts/friend${index}/likes/${userId}`]: { userId, postId: `friend${index}` },
      [`posts/friend${index}/comments/first`]: { userId, postId: `friend${index}` },
      [`posts/friend${index}/comments/second`]: { userId, postId: `friend${index}` },
      [`users/person${index}`]: {
        ...friend,
        id: `person${index}`,
        followersCount: 7,
        followingCount: 9,
      },
      [`follows/${userId}_person${index}`]: { followerId: userId, followingId: `person${index}` },
      [`follows/person${index}_${userId}`]: { followerId: `person${index}`, followingId: userId },
      [`blocks/${userId}_blocked${index}`]: { blockerId: userId, blockedId: `blocked${index}` },
      [`users/${userId}/savedSteps/friend${index}`]: { createdAt: new Date() },
    }));

    await deleteLearner(learner);
    expect(await readDocumentsWith([userId])).toEqual({});
    expect((await getTestDb().collectionGroup('likes').get()).size).toBe(0);
    const friendPosts = await readMany((index) => `posts/friend${index}`);
    expect(friendPosts.every((post) => post?.likesCount === 2 && post.commentsCount === 3)).toBe(
      true,
    );
    const people = await readMany((index) => `users/person${index}`);
    expect(
      people.every((person) => person?.followersCount === 6 && person.followingCount === 8),
    ).toBe(true);
  });
});
