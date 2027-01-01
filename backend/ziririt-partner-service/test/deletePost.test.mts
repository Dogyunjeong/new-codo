import { randomUUID } from 'node:crypto';
import { FileTypes } from '@base/shared-types';
import { describe, expect, it } from 'vitest';
import type { ProgressPost } from '../../../packages/shared-api-controllers/src/firestore/types.mts';
import { deletePost } from '../src/deletion.mts';
import { toPostId } from '../src/ids.mts';
import type { PartnerContext } from '../src/partnerContext.mts';
import { addReaction } from '../src/reactions.mts';
import { reportPost } from '../src/reports.mts';
import { shareMilestone } from '../src/sharing.mts';
import { commentInApp, createZiriritPost, likeInApp, quoteInApp } from './support/appActions.mts';
import { createLearner, createPost, createZiriritUser } from './support/emulator.mts';
import {
  actBeforeReading,
  breakAfterNextChange,
  refuseEveryTransaction,
  runEveryTransactionTwice,
  watchTransactions,
} from './support/interruptions.mts';
import { readDocument, readDocumentsWith } from './support/storedDocuments.mts';

const toPhotos = (...urls: string[]): ProgressPost['mediaFiles'] =>
  urls.map((originalUrl) => ({ type: FileTypes.MediaType.IMAGE, originalUrl }));

/** Three steps of one journey, the last one last. */
const createJourney = async (
  learner: PartnerContext,
  overrides: Partial<ProgressPost>[] = [{}, {}, {}],
): Promise<ProgressPost[]> => {
  const journeyId = randomUUID();
  const createFrom = async (index: number): Promise<ProgressPost[]> => {
    if (index === overrides.length) {
      return [];
    }

    const post = await createPost({
      userId: learner.learner.userId,
      journeyId,
      happenedAt: new Date(Date.UTC(2026, 0, index + 1)),
      ...overrides[index],
    });
    return [post, ...(await createFrom(index + 1))];
  };

  return createFrom(0);
};

const readTotals = async ({ userId, journeyId }: ProgressPost) => {
  const [user, journey] = await Promise.all([
    readDocument(`users/${userId}`),
    readDocument(`journeys/${journeyId}`),
  ]);

  return {
    userSteps: user?.stepsCount,
    journeySteps: journey?.stepsCount,
    lastDay: journey?.lastStepAt?.toDate().getUTCDate() ?? null,
    cover: journey?.coverImageUrl,
  };
};

const findPathsOf = async (postId: string): Promise<string[]> =>
  Object.keys(await readDocumentsWith([postId]));

/** A post with a like and a comment from each app, which a step in the app quotes. */
const createPopularPost = async (author: PartnerContext) => {
  const [post] = await createJourney(author, [{}]);
  const [reader, writer] = await Promise.all([createZiriritUser(), createZiriritUser()]);
  const quotingPost = await createZiriritPost({ userId: writer.id });
  await likeInApp(reader.id, post.id);
  await addReaction(createLearner(), post.id);
  await commentInApp(reader.id, post.id, 'Well done');
  await quoteInApp(quotingPost.id, post.id);

  return { post, reader, quotingPost };
};

describe('deleting an own post', () => {
  it('removes it with its likes and comments, and all quotes of it', async () => {
    const author = createLearner();
    const { post, reader, quotingPost } = await createPopularPost(author);
    const privatePost = await createZiriritPost({ isPrivate: true });
    await quoteInApp(privatePost.id, post.id);
    await likeInApp(reader.id, quotingPost.id);
    await reportPost(createLearner(), post.id, 'spam');
    const likedQuotingPost = await readDocument(`posts/${quotingPost.id}`);

    await deletePost(author, post.id);
    const leftPaths = await findPathsOf(post.id);
    expect(leftPaths).toHaveLength(1);
    expect(leftPaths[0]).toMatch(/^reports\//);
    const { inspiredBy, ...otherFields } = likedQuotingPost!;
    expect(inspiredBy.stepId).toBe(post.id);
    expect(await readDocument(`posts/${quotingPost.id}`)).toEqual(otherFields);
    expect(await readDocument(`posts/${quotingPost.id}/likes/${reader.id}`)).toBeDefined();
    expect(await readDocument(`posts/${privatePost.id}`)).toMatchObject({
      content: privatePost.content,
    });
  });

  it('leaves everything of other posts alone', async () => {
    const author = createLearner();
    const { post } = await createPopularPost(author);
    const other = await createPopularPost(author);
    const otherIds = [other.post.id, other.post.journeyId];
    const otherDocuments = await readDocumentsWith(otherIds);

    await deletePost(author, post.id);
    expect(Object.keys(otherDocuments)).toHaveLength(6);
    expect(await readDocumentsWith(otherIds)).toEqual(otherDocuments);
  });

  it.each([
    {
      name: 'the latest of several',
      index: 2,
      posts: [{ mediaFiles: toPhotos('1.jpg') }, { mediaFiles: toPhotos('2.jpg', '2b.jpg') }, {}],
      totals: { userSteps: 2, journeySteps: 2, lastDay: 2, cover: '2.jpg' },
    },
    {
      name: 'an older one',
      index: 0,
      posts: [{ mediaFiles: toPhotos('1.jpg') }, {}, { mediaFiles: toPhotos('3.jpg') }],
      totals: { userSteps: 2, journeySteps: 2, lastDay: 3, cover: '3.jpg' },
    },
    {
      name: 'the only one with a photo',
      index: 1,
      posts: [{}, { mediaFiles: toPhotos('2.jpg') }, {}],
      totals: { userSteps: 2, journeySteps: 2, lastDay: 3, cover: undefined },
    },
    {
      name: 'the only one that counts',
      index: 0,
      posts: [
        { mediaFiles: toPhotos('1.jpg') },
        { isPrivate: true, isStepPrivate: true, mediaFiles: toPhotos('2.jpg') },
      ],
      totals: { userSteps: 0, journeySteps: 0, lastDay: null, cover: undefined },
    },
  ])('sets the totals right after $name', async ({ index, posts, totals }) => {
    const author = createLearner();
    const journey = await createJourney(author, posts);
    const cover = journey[index].mediaFiles?.[0]?.originalUrl;
    await author.db
      .doc(`journeys/${journey[0].journeyId}`)
      .update({ coverImageUrl: cover ?? '2.jpg' });

    await deletePost(author, journey[index].id);
    expect(await readTotals(journey[index])).toEqual(totals);
  });

  it('succeeds when it is gone already, or never was', async () => {
    const author = createLearner();
    const [post] = await createJourney(author);
    await deletePost(author, post.id);
    const totals = await readTotals(post);

    await Promise.all(
      [post.id, 'missing', '', '.', 'a/b', `${post.id}/likes/x`].map((postId) =>
        expect(deletePost(author, postId)).resolves.toBeUndefined(),
      ),
    );
    expect(await readTotals(post)).toEqual(totals);
  });

  it('works without a journey and a profile', async () => {
    const author = createLearner();
    const [post] = await createJourney(author, [{}]);
    await author.db.doc(`users/${post.userId}`).delete();
    await author.db.doc(`journeys/${post.journeyId}`).delete();

    await deletePost(author, post.id);
    expect(await findPathsOf(post.id)).toEqual([]);
    expect(await readDocumentsWith([post.journeyId])).toEqual({});
  });
});

describe('a post that is not the learner’s own', () => {
  it('cannot be deleted', async () => {
    const post = await createPost();
    await likeInApp((await createZiriritUser()).id, post.id);
    const documentsBefore = await readDocumentsWith([post.id]);

    await expect(deletePost(createLearner(), post.id)).rejects.toMatchObject({
      code: 'not-found',
    });
    expect(await readDocumentsWith([post.id])).toEqual(documentsBefore);
  });

  it('stays as it is, and looks like one that is gone, when they cannot see it', async () => {
    const author = createLearner();
    const { userId } = author.learner;
    const posts = await Promise.all([
      createZiriritPost(),
      createZiriritPost({ isPrivate: true }),
      createPost({ isPrivate: true }),
      // Somebody else is deleting it right now.
      createPost({ isPrivate: true, isStepPrivate: true }),
      // Theirs, but not from this partner app.
      createZiriritPost({ userId }),
    ]);
    await likeInApp((await createZiriritUser()).id, posts[0].id);
    const postIds = posts.map(({ id }) => id);
    const documentsBefore = await readDocumentsWith(postIds);

    await Promise.all(
      [...postIds, 'missing'].map((postId) =>
        expect(deletePost(author, postId)).resolves.toBeUndefined(),
      ),
    );
    expect(await readDocumentsWith(postIds)).toEqual(documentsBefore);
  });

  it('does not open a way to what belongs to it', async () => {
    const author = createLearner();
    const post = await createPost();
    const reader = await createZiriritUser();
    await likeInApp(reader.id, post.id);

    await deletePost(author, `${post.id}/likes/${reader.id}`);
    expect(await readDocument(`posts/${post.id}/likes/${reader.id}`)).toBeDefined();
  });
});

describe('a deletion of a post that does not go smoothly', () => {
  const TOTALS_WITHOUT_LAST = { userSteps: 2, journeySteps: 2, lastDay: 2, cover: undefined };

  it('counts once when the same post is deleted several times at once', async () => {
    const author = createLearner();
    const journey = await createJourney(author);

    await Promise.all(Array.from({ length: 4 }, () => deletePost(author, journey[2].id)));
    expect(await readTotals(journey[2])).toEqual(TOTALS_WITHOUT_LAST);
    expect(await findPathsOf(journey[2].id)).toEqual([]);
  });

  it('counts right when several posts of a journey are deleted at once', async () => {
    const author = createLearner();
    const journey = await createJourney(author, [{}, {}, {}, {}, {}]);

    await Promise.all(journey.slice(1).map(({ id }) => deletePost(author, id)));
    expect(await readTotals(journey[0])).toEqual({
      userSteps: 1,
      journeySteps: 1,
      lastDay: 1,
      cover: undefined,
    });
  });

  it('sees that another one was deleted just before it works out the totals', async () => {
    const author = createLearner();
    const journey = await createJourney(author);
    let isDeleted = false;
    const deleteOther = async (): Promise<void> => {
      if (isDeleted) {
        return;
      }

      isDeleted = true;
      await deletePost(author, journey[1].id);
    };

    await deletePost({ ...author, db: actBeforeReading(author.db, deleteOther) }, journey[2].id);
    expect(isDeleted).toBe(true);
    expect(await readTotals(journey[0])).toMatchObject({ journeySteps: 1, lastDay: 1 });
  });

  it('counts once when answers get lost and everything is saved again', async () => {
    const author = createLearner();
    const journey = await createJourney(author);
    await likeInApp((await createZiriritUser()).id, journey[2].id);

    await deletePost({ ...author, db: runEveryTransactionTwice(author.db) }, journey[2].id);
    expect(await readTotals(journey[2])).toEqual(TOTALS_WITHOUT_LAST);
    expect(await findPathsOf(journey[2].id)).toEqual([]);
  });

  it('goes on while others keep changing the same documents', async () => {
    const author = createLearner();
    const { post } = await createPopularPost(author);

    await deletePost({ ...author, db: refuseEveryTransaction(author.db, 9) }, post.id);
    expect(await findPathsOf(post.id)).toEqual([]);
  });

  it('is finished by the next calls wherever it broke off', async () => {
    const author = createLearner();
    const { post, quotingPost } = await createPopularPost(author);

    const breakUntilDone = async (brokenCalls = 0): Promise<number> => {
      const db = breakAfterNextChange(author.db);
      const error = await deletePost({ ...author, db }, post.id).catch((reason) => reason);

      if (!error) {
        return brokenCalls;
      }

      expect(error).toEqual(new Error('connection lost'));
      expect(await readTotals(post)).toMatchObject({ userSteps: 0, journeySteps: 0 });
      return breakUntilDone(brokenCalls + 1);
    };

    // Hiding it, and deleting its quotes, its likes, its comments and itself.
    expect(await breakUntilDone()).toBe(5);
    expect(await findPathsOf(post.id)).toEqual([]);
    expect(await readDocument(`posts/${quotingPost.id}`)).not.toHaveProperty('inspiredBy');
  });

  it('leaves nothing behind that others add meanwhile', async () => {
    const author = createLearner();
    const { post, quotingPost } = await createPopularPost(author);
    const [lateReader, latePost] = await Promise.all([createZiriritUser(), createZiriritPost()]);
    const addEverything = async (): Promise<void> => {
      await Promise.allSettled([
        likeInApp(lateReader.id, post.id),
        commentInApp(lateReader.id, post.id, 'Late'),
        addReaction(createLearner(), post.id),
        quoteInApp(quotingPost.id, post.id),
        quoteInApp(latePost.id, post.id),
      ]);
    };

    await deletePost(
      { ...author, db: watchTransactions(author.db, { before: addEverything }) },
      post.id,
    );
    expect(await findPathsOf(post.id)).toEqual([]);
  });
});

describe('a milestone that is shared again', () => {
  const request = () => ({
    shareId: randomUUID(),
    content: 'I can read Hangul now!',
    learningLanguage: 'ko',
  });

  it('starts anew after a deletion that broke off', async () => {
    const author = createLearner();
    const milestone = request();
    const { id } = await shareMilestone(author, milestone);
    await likeInApp((await createZiriritUser()).id, id);
    const db = breakAfterNextChange(author.db);
    await expect(deletePost({ ...author, db }, id)).rejects.toThrow('connection lost');

    expect(await shareMilestone(author, milestone)).toMatchObject({ id, reactionsCount: 0 });
    expect(await readTotals((await readDocument(`posts/${id}`)) as ProgressPost)).toMatchObject({
      userSteps: 1,
      journeySteps: 1,
    });
    expect((await findPathsOf(id)).filter((path) => path.includes('/likes/'))).toEqual([]);
  });

  it('is left alone by an older deletion that is still running', async () => {
    const author = createLearner();
    const milestone = request();
    const postId = toPostId(author.learner, milestone.shareId);
    const reader = await createZiriritUser();
    await shareMilestone(author, milestone);
    await likeInApp(reader.id, postId);

    // Another call finishes the deletion right after this one hid the post.
    let transactionsCount = 0;
    const shareAgain = async (): Promise<void> => {
      transactionsCount += 1;

      if (transactionsCount === 2) {
        await deletePost(author, postId);
        await shareMilestone(author, milestone);
        await likeInApp(reader.id, postId);
      }
    };

    await deletePost(
      { ...author, db: watchTransactions(author.db, { before: shareAgain }) },
      postId,
    );
    expect(transactionsCount).toBe(2);
    expect(await readDocument(`posts/${postId}`)).toMatchObject({
      isPrivate: false,
      likesCount: 1,
    });
    expect(await readDocument(`posts/${postId}/likes/${reader.id}`)).toBeDefined();
    expect(await readDocument(`users/${author.learner.userId}`)).toMatchObject({ stepsCount: 1 });
  });
});
