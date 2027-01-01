import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { deleteLearner } from '../src/deletion.mts';
import { getDeletionRef, type PartnerContext } from '../src/partnerContext.mts';
import { shareMilestone } from '../src/sharing.mts';
import {
  commentInApp,
  createZiriritPost,
  followInApp,
  likeInApp,
  quoteInApp,
} from './support/appActions.mts';
import { createBusyLearner, type BusyLearner } from './support/busyLearner.mts';
import { createLearner, createPost, createZiriritUser } from './support/emulator.mts';
import {
  breakAfterNextChange,
  refuseEveryTransaction,
  runEveryTransactionTwice,
  watchTransactions,
} from './support/interruptions.mts';
import { readDocument, readDocumentsWith, storeDocuments } from './support/storedDocuments.mts';

const share = (ctx: PartnerContext) =>
  shareMilestone(ctx, {
    shareId: randomUUID(),
    content: 'I can read Hangul now!',
    learningLanguage: 'ko',
  });

const hasMark = async ({ db, learner }: PartnerContext): Promise<boolean> =>
  (await getDeletionRef(db, learner.userId).get()).exists;

const expectOnlyOthersLeft = async (busyLearner: BusyLearner): Promise<void> => {
  const { peopleIds, remainingDocuments } = busyLearner;
  expect(await readDocumentsWith(peopleIds)).toEqual(remainingDocuments);
};

describe('deleting a learner', () => {
  it('leaves what there was without them, and the blocks and reports of others', async () => {
    const busyLearner = await createBusyLearner();
    const { ctx, remainingDocuments } = busyLearner;
    const { userId } = ctx.learner;

    await deleteLearner(ctx);
    await expectOnlyOthersLeft(busyLearner);
    const keptPaths = Object.keys(remainingDocuments).filter((path) => path.includes(userId));
    expect(keptPaths.map((path) => path.split('/')[0]).sort()).toEqual(['blocks', 'reports']);
  });

  it('succeeds when nothing is stored, and leaves no mark', async () => {
    const learner = createLearner();

    await deleteLearner(learner);
    await deleteLearner(learner);
    expect(await readDocumentsWith([learner.learner.userId])).toEqual({});
  });

  it('lets them start anew afterwards', async () => {
    const { ctx } = await createBusyLearner();
    await deleteLearner(ctx);

    await share(ctx);
    expect(await readDocument(`users/${ctx.learner.userId}`)).toMatchObject({
      stepsCount: 1,
      journeysCount: 1,
      followersCount: 0,
      followingCount: 0,
    });
  });

  it('never touches somebody who signed up in Ziririt', async () => {
    const author = await createZiriritUser();
    await createPost({ userId: author.id });
    const documentsBefore = await readDocumentsWith([author.id]);
    const ctx: PartnerContext = {
      ...createLearner(),
      learner: { userId: author.id, source: 'woojoolearn' },
    };

    await expect(deleteLearner(ctx)).rejects.toThrow('partner app');
    expect(await readDocumentsWith([author.id])).toEqual(documentsBefore);
  });

  it('never lowers a count below zero', async () => {
    const { ctx, friendId, friendPostId } = await createBusyLearner();
    const { db } = ctx;
    await db.doc(`users/${friendId}`).update({ followersCount: 0, followingCount: 0 });
    await db.doc(`posts/${friendPostId}`).update({ likesCount: 0, commentsCount: 1 });

    await deleteLearner(ctx);
    expect(await readDocument(`users/${friendId}`)).toMatchObject({
      followersCount: 0,
      followingCount: 0,
    });
    expect(await readDocument(`posts/${friendPostId}`)).toMatchObject({
      likesCount: 0,
      commentsCount: 0,
    });
  });

  it('also deletes what belongs to posts and people that are gone', async () => {
    const learner = createLearner();
    const { userId } = learner.learner;
    await storeDocuments({
      [`posts/gone/likes/${userId}`]: { userId, postId: 'gone' },
      ['posts/gone/comments/c1']: { id: 'c1', userId, postId: 'gone' },
      [`follows/${userId}_gone`]: { followerId: userId, followingId: 'gone' },
      [`follows/gone_${userId}`]: { followerId: 'gone', followingId: userId },
    });

    await deleteLearner(learner);
    expect(await readDocumentsWith([userId, 'gone'])).toEqual({});
  });

  it('leaves a username alone that belongs to somebody else', async () => {
    const owner = await createZiriritUser();
    const learner = createLearner();
    await createPost({ userId: learner.learner.userId });
    await learner.db.doc(`users/${learner.learner.userId}`).update({ username: owner.username });

    await deleteLearner(learner);
    expect(await readDocument(`usernames/${owner.username}`)).toMatchObject({ userId: owner.id });
  });
});

describe('a deletion of a learner that does not go smoothly', () => {
  it('is finished by the next calls wherever it broke off', async () => {
    const busyLearner = await createBusyLearner();
    const { ctx } = busyLearner;

    const breakUntilNothingIsLeft = async (brokenCalls = 1): Promise<number> => {
      const db = breakAfterNextChange(ctx.db);
      await expect(deleteLearner({ ...ctx, db })).rejects.toThrow('connection lost');

      if (!(await hasMark(ctx))) {
        return brokenCalls;
      }

      await expect(share(ctx)).rejects.toMatchObject({ code: 'deletion-in-progress' });
      return breakUntilNothingIsLeft(brokenCalls + 1);
    };

    // At least once for each kind of document, and for the mark.
    expect(await breakUntilNothingIsLeft()).toBeGreaterThanOrEqual(14);
    await expectOnlyOthersLeft(busyLearner);
  });

  it('counts once when answers get lost and everything is saved again', async () => {
    const busyLearner = await createBusyLearner();
    const { ctx } = busyLearner;

    await deleteLearner({ ...ctx, db: runEveryTransactionTwice(ctx.db) });
    await expectOnlyOthersLeft(busyLearner);
  });

  it('goes on while others keep changing the same documents', async () => {
    const busyLearner = await createBusyLearner();
    const { ctx } = busyLearner;

    await deleteLearner({ ...ctx, db: refuseEveryTransaction(ctx.db, 9) });
    await expectOnlyOthersLeft(busyLearner);
  });

  it('counts once when several calls run at the same time', async () => {
    const busyLearner = await createBusyLearner();

    await Promise.all(Array.from({ length: 3 }, () => deleteLearner(busyLearner.ctx)));
    await expectOnlyOthersLeft(busyLearner);
  });

  it('works for two people at once who have to do with each other', async () => {
    const { ctx, classmate, postId } = await createBusyLearner();
    await likeInApp(classmate.learner.userId, postId);
    await followInApp(classmate.learner.userId, ctx.learner.userId);

    await Promise.all([deleteLearner(ctx), deleteLearner(classmate)]);
    const leftDocuments = await readDocumentsWith([ctx.learner.userId, classmate.learner.userId]);
    expect(Object.keys(leftDocuments).filter((path) => !/^(blocks|reports)\//.test(path))).toEqual(
      [],
    );
  });

  it('can go on from a mark of any kind', async () => {
    const busyLearner = await createBusyLearner();
    const { db, learner } = busyLearner.ctx;
    await getDeletionRef(db, learner.userId).set({ startedBy: 'hand' });

    await deleteLearner(busyLearner.ctx);
    await expectOnlyOthersLeft(busyLearner);
  });
});

describe('what happens during the deletion of a learner', () => {
  it('leaves nothing behind that others add', async () => {
    const busyLearner = await createBusyLearner();
    const { ctx, classmate, friendId, friendPostId, postId } = busyLearner;
    const { userId } = ctx.learner;
    let acceptedCount = 0;
    const addEverything = async (): Promise<void> => {
      const results = await Promise.allSettled([
        likeInApp(classmate.learner.userId, postId),
        commentInApp(friendId, postId, 'Late'),
        quoteInApp(friendPostId, postId),
        followInApp(friendId, userId),
        followInApp(classmate.learner.userId, userId),
      ]);
      acceptedCount += results.filter(({ status }) => status === 'fulfilled').length;
    };

    await deleteLearner({ ...ctx, db: watchTransactions(ctx.db, { before: addEverything }) });
    // All of it before the deletion, and after that the follows until the profile is gone.
    expect(acceptedCount).toBeGreaterThan(5);
    await expectOnlyOthersLeft(busyLearner);
  });

  it('refuses or cleans up what the learner shares', async () => {
    const busyLearner = await createBusyLearner();
    const { ctx } = busyLearner;
    const outcomes: string[] = [];
    const tryToShare = async (): Promise<void> => {
      outcomes.push(
        await share(ctx).then(
          () => 'shared',
          ({ code }) => code,
        ),
      );
    };

    await deleteLearner({ ...ctx, db: watchTransactions(ctx.db, { before: tryToShare }) });
    expect(outcomes[0]).toBe('shared');
    expect(new Set(outcomes.slice(1))).toEqual(new Set(['deletion-in-progress']));
    await expectOnlyOthersLeft(busyLearner);
  });

  it('keeps counts right when sharing and deleting really overlap', async () => {
    const learner = createLearner();
    const { userId } = learner.learner;
    await share(learner);

    const results = await Promise.allSettled([
      share(learner),
      deleteLearner(learner),
      share(learner),
      share(learner),
    ]);
    expect(results[1].status).toBe('fulfilled');
    const documents = await readDocumentsWith([userId]);
    const findAll = (collection: string) =>
      Object.entries(documents).filter(([path]) => path.startsWith(`${collection}/`));
    const postsCount = findAll('posts').length;
    // Either nothing is left, or only what was shared after the deletion.
    expect(findAll('users').map(([, user]) => user.stepsCount)).toEqual(
      postsCount > 0 ? [postsCount] : [],
    );
    expect(findAll('journeys').map(([, journey]) => journey.stepsCount)).toEqual(
      postsCount > 0 ? [postsCount] : [],
    );
    expect(findAll('usernames')).toHaveLength(Math.min(postsCount, 1));
    expect(await hasMark(learner)).toBe(false);
  });

  it('leaves alone what is shared after another call finished it', async () => {
    const { ctx } = await createBusyLearner();
    let transactionsCount = 0;
    const finishAndShareAgain = async (): Promise<void> => {
      transactionsCount += 1;

      if (transactionsCount === 3) {
        await deleteLearner(ctx);
        await share(ctx);
      }
    };

    await deleteLearner({ ...ctx, db: watchTransactions(ctx.db, { before: finishAndShareAgain }) });
    expect(transactionsCount).toBe(3);
    expect(await readDocument(`users/${ctx.learner.userId}`)).toMatchObject({ stepsCount: 1 });
  });

  it('does not end a later deletion that is not finished', async () => {
    const { ctx } = await createBusyLearner();
    let transactionsCount = 0;
    const startLaterDeletion = async (): Promise<void> => {
      transactionsCount += 1;

      if (transactionsCount === 3) {
        await deleteLearner(ctx);
        await share(ctx);
        const db = breakAfterNextChange(ctx.db);
        await expect(deleteLearner({ ...ctx, db })).rejects.toThrow('connection lost');
      }
    };

    await deleteLearner({ ...ctx, db: watchTransactions(ctx.db, { before: startLaterDeletion }) });
    expect(await hasMark(ctx)).toBe(true);
    expect(await readDocument(`users/${ctx.learner.userId}`)).toBeDefined();

    await deleteLearner(ctx);
    expect(await hasMark(ctx)).toBe(false);
    expect(await readDocument(`users/${ctx.learner.userId}`)).toBeUndefined();
  });

  it('takes the quotes out of private posts of others too', async () => {
    const { ctx, postId } = await createBusyLearner();
    const quotingPost = await createZiriritPost();
    await quoteInApp(quotingPost.id, postId);
    await ctx.db.doc(`posts/${quotingPost.id}`).update({ isPrivate: true });

    await deleteLearner(ctx);
    expect(await readDocument(`posts/${quotingPost.id}`)).not.toHaveProperty('inspiredBy');
  });
});
