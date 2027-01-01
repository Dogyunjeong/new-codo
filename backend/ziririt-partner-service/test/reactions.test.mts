import { describe, expect, it } from 'vitest';
import type { ProgressPost } from '../../../packages/shared-api-controllers/src/firestore/types.mts';
import { getBlockId, getDeletionRef, type PartnerContext } from '../src/partnerContext.mts';
import { addReaction, removeReaction } from '../src/reactions.mts';
import { commentInApp, createZiriritPost, likeInApp } from './support/appActions.mts';
import { createLearner, createPost, createZiriritUser, getTestDb } from './support/emulator.mts';
import { readDocument, readDocumentsWith, readPaths } from './support/storedDocuments.mts';
import {
  refuseEveryTransaction,
  runEveryTransactionTwice,
  watchTransactions,
} from './support/interruptions.mts';

const MANY = 10;

const createLearners = (count: number): PartnerContext[] =>
  Array.from({ length: count }, createLearner);

const readLikes = (postId: string): Promise<string[]> =>
  readPaths(getTestDb().collection(`posts/${postId}/likes`));

const readLikesCount = async (postId: string): Promise<number> =>
  (await readDocument(`posts/${postId}`))?.likesCount;

const storeBlock = (blockerId: string, blockedId: string) =>
  getTestDb()
    .doc(`blocks/${getBlockId(blockerId, blockedId)}`)
    .set({ blockerId, blockedId, createdAt: new Date() });

describe('reacting to a post', () => {
  it('stores the like of the app, counts it, and makes no profile', async () => {
    const reader = createLearner();
    const { userId } = reader.learner;
    const post = await createPost();

    expect(await addReaction(reader, post.id)).toEqual({ reactionsCount: 1, isReactedByMe: true });
    expect(await readDocumentsWith([userId])).toEqual({
      [`posts/${post.id}/likes/${userId}`]: {
        userId,
        postId: post.id,
        postType: 'progress_post',
        createdAt: expect.anything(),
      },
    });
    expect(await readDocument(`posts/${post.id}`)).toMatchObject({
      likesCount: 1,
      commentsCount: 0,
    });
  });

  it('counts people from both apps, each of them once', async () => {
    const [reader, otherReader] = createLearners(2);
    const ziriritUser = await createZiriritUser();
    const post = await createPost();
    await likeInApp(ziriritUser.id, post.id);

    await addReaction(reader, post.id);
    expect(await addReaction(otherReader, post.id)).toEqual({
      reactionsCount: 3,
      isReactedByMe: true,
    });
    expect(await removeReaction(reader, post.id)).toEqual({
      reactionsCount: 2,
      isReactedByMe: false,
    });
    expect(await readLikes(post.id)).toEqual(
      [ziriritUser.id, otherReader.learner.userId]
        .map((userId) => `posts/${post.id}/likes/${userId}`)
        .sort(),
    );
  });

  it('works on an own post, as in the app', async () => {
    const author = createLearner();
    const post = await createPost({ userId: author.learner.userId });

    expect((await addReaction(author, post.id)).reactionsCount).toBe(1);
  });

  it('counts once when the same person reacts several times at once', async () => {
    const reader = createLearner();
    const post = await createPost();

    const answers = await Promise.all(
      Array.from({ length: 5 }, () => addReaction(reader, post.id)),
    );
    expect(answers).toEqual(Array(5).fill({ reactionsCount: 1, isReactedByMe: true }));
    expect(await addReaction(reader, post.id)).toEqual({ reactionsCount: 1, isReactedByMe: true });
    expect(await readLikesCount(post.id)).toBe(1);

    await Promise.all(Array.from({ length: 5 }, () => removeReaction(reader, post.id)));
    expect(await removeReaction(reader, post.id)).toEqual({
      reactionsCount: 0,
      isReactedByMe: false,
    });
    expect(await readLikesCount(post.id)).toBe(0);
    expect(await readLikes(post.id)).toEqual([]);
  });

  it(`counts ${MANY} people who react at the same moment`, async () => {
    const readers = createLearners(MANY);
    const post = await createPost();

    await Promise.all(readers.map((reader) => addReaction(reader, post.id)));
    expect(await readLikesCount(post.id)).toBe(MANY);
    expect(await readLikes(post.id)).toHaveLength(MANY);

    await Promise.all(readers.map((reader) => removeReaction(reader, post.id)));
    expect(await readLikesCount(post.id)).toBe(0);
    expect(await readLikes(post.id)).toEqual([]);
  });

  it('goes on while many others react to the same post', async () => {
    const reader = createLearner();
    const db = refuseEveryTransaction(reader.db, 9);
    const post = await createPost();

    expect((await addReaction({ ...reader, db }, post.id)).reactionsCount).toBe(1);
    expect((await removeReaction({ ...reader, db }, post.id)).reactionsCount).toBe(0);
  });

  it('counts once when its answer gets lost and it is saved again', async () => {
    const reader = createLearner();
    const db = runEveryTransactionTwice(reader.db);
    const post = await createPost({ likesCount: 4 });

    expect((await addReaction({ ...reader, db }, post.id)).reactionsCount).toBe(5);
    expect((await removeReaction({ ...reader, db }, post.id)).reactionsCount).toBe(4);
  });

  it.each(['the learner', 'the author'])(
    'is refused when %s blocked the other',
    async (blocker) => {
      const reader = createLearner();
      const { userId } = reader.learner;
      const post = await createPost();
      await (blocker === 'the learner'
        ? storeBlock(userId, post.userId)
        : storeBlock(post.userId, userId));

      await expect(addReaction(reader, post.id)).rejects.toMatchObject({ code: 'blocked' });
      expect(await readLikes(post.id)).toEqual([]);
      expect(await readLikesCount(post.id)).toBe(0);
    },
  );

  it('is refused while the data of the learner is being deleted', async () => {
    const reader = createLearner();
    const post = await createPost();
    await getDeletionRef(reader.db, reader.learner.userId).set({ startedAt: new Date() });

    await expect(addReaction(reader, post.id)).rejects.toMatchObject({
      code: 'deletion-in-progress',
    });
    expect(await readLikes(post.id)).toEqual([]);
  });

  it.each([
    {
      change: 'becomes private',
      code: 'not-found',
      makeChange: (post: ProgressPost) =>
        getTestDb().doc(`posts/${post.id}`).update({ isPrivate: true }),
    },
    {
      change: 'is gone',
      code: 'not-found',
      makeChange: (post: ProgressPost) => getTestDb().doc(`posts/${post.id}`).delete(),
    },
    {
      change: 'gets an author who blocks them',
      code: 'blocked',
      makeChange: (post: ProgressPost, userId: string) => storeBlock(post.userId, userId),
    },
  ])('is refused when the post $change at the last moment', async ({ code, makeChange }) => {
    const reader = createLearner();
    const post = await createPost();
    const db = watchTransactions(reader.db, {
      before: async () => void (await makeChange(post, reader.learner.userId)),
    });

    await expect(addReaction({ ...reader, db }, post.id)).rejects.toMatchObject({ code });
    expect(await readLikes(post.id)).toEqual([]);
  });
});

describe('a post that the learner may not see', () => {
  const createHiddenPosts = async (): Promise<string[]> => {
    const posts = await Promise.all([
      createPost({ isPrivate: true }),
      createPost({ isPrivate: true, isStepPrivate: true }),
      createZiriritPost(),
    ]);
    return posts.map(({ id }) => id);
  };

  it('cannot be told from one that does not exist', async () => {
    const reader = createLearner();
    const visiblePost = await createPost();
    await commentInApp((await createZiriritUser()).id, visiblePost.id, 'Nice');
    const [commentPath] = await readPaths(
      getTestDb().collection(`posts/${visiblePost.id}/comments`),
    );
    const postOfBlocker = await createPost({ isPrivate: true });
    await storeBlock(postOfBlocker.userId, reader.learner.userId);
    const postIds = [
      ...(await createHiddenPosts()),
      postOfBlocker.id,
      'missing',
      '',
      '.',
      `${visiblePost.id}/likes`,
      commentPath.replace('posts/', ''),
    ];

    await Promise.all(
      postIds.flatMap((postId) =>
        [addReaction, removeReaction].map((act) =>
          expect(act(reader, postId)).rejects.toMatchObject({
            code: 'not-found',
            message: 'There is no such post',
          }),
        ),
      ),
    );
    expect(Object.keys(await readDocumentsWith([reader.learner.userId]))).toEqual([
      `blocks/${getBlockId(postOfBlocker.userId, reader.learner.userId)}`,
    ]);
  });
});

describe('taking back a reaction', () => {
  it.each([
    ['became private', { isPrivate: true }],
    ['was hidden by its author', { isPrivate: true, isStepPrivate: true }],
  ])('works after the post %s', async (_name, changes) => {
    const [reader, otherReader] = createLearners(2);
    const post = await createPost();
    await addReaction(reader, post.id);
    await addReaction(otherReader, post.id);
    await getTestDb().doc(`posts/${post.id}`).update(changes);

    expect(await removeReaction(reader, post.id)).toEqual({
      reactionsCount: 1,
      isReactedByMe: false,
    });
    expect(await readLikes(post.id)).toEqual([
      `posts/${post.id}/likes/${otherReader.learner.userId}`,
    ]);
    // The reaction of somebody else gives no right to hear about the post.
    await expect(removeReaction(createLearner(), post.id)).rejects.toMatchObject({
      code: 'not-found',
    });
  });

  it('works across a block', async () => {
    const reader = createLearner();
    const post = await createPost();
    await addReaction(reader, post.id);
    await storeBlock(post.userId, reader.learner.userId);

    expect(await removeReaction(reader, post.id)).toEqual({
      reactionsCount: 0,
      isReactedByMe: false,
    });
  });

  it('works while the data of the learner is being deleted', async () => {
    const reader = createLearner();
    const post = await createPost();
    await addReaction(reader, post.id);
    await getDeletionRef(reader.db, reader.learner.userId).set({ startedAt: new Date() });

    expect((await removeReaction(reader, post.id)).isReactedByMe).toBe(false);
    expect(await readLikes(post.id)).toEqual([]);
  });

  it('answers with the count when there was none of their own', async () => {
    const post = await createPost();
    await likeInApp((await createZiriritUser()).id, post.id);

    expect(await removeReaction(createLearner(), post.id)).toEqual({
      reactionsCount: 1,
      isReactedByMe: false,
    });
    expect(await readLikesCount(post.id)).toBe(1);
  });

  it('never gives a count below zero', async () => {
    const reader = createLearner();
    const post = await createPost();
    await addReaction(reader, post.id);
    await getTestDb().doc(`posts/${post.id}`).update({ likesCount: 0 });

    expect((await removeReaction(reader, post.id)).reactionsCount).toBe(0);
    expect(await readLikesCount(post.id)).toBe(0);
  });
});
