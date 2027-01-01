import { describe, expect, it } from 'vitest';
import { deletePost } from '../src/deletion.mts';
import { getBlockId, getDeletionRef } from '../src/partnerContext.mts';
import { reportPost } from '../src/reports.mts';
import { shareMilestone } from '../src/sharing.mts';
import { createZiriritPost } from './support/appActions.mts';
import { createLearner, createPost, getTestDb } from './support/emulator.mts';
import { readDocument, readDocumentsWith } from './support/storedDocuments.mts';

describe('reporting a post', () => {
  it('stores the report of the app, and makes no profile', async () => {
    const reporter = createLearner();
    const { userId } = reporter.learner;
    const post = await createPost();

    await reportPost(reporter, post.id, 'bullying');
    expect(await readDocumentsWith([userId])).toEqual({
      [`reports/${userId}_${post.id}`]: {
        id: `${userId}_${post.id}`,
        reporterId: userId,
        stepId: post.id,
        reportedUserId: post.userId,
        reason: 'bullying',
        createdAt: expect.anything(),
      },
    });
  });

  it('keeps the first report of each person', async () => {
    const [reporter, otherReporter] = [createLearner(), createLearner()];
    const post = await createPost();
    const readReason = async ({ learner }: typeof reporter) =>
      (await readDocument(`reports/${learner.userId}_${post.id}`))?.reason;

    await Promise.all(Array.from({ length: 5 }, () => reportPost(reporter, post.id, 'spam')));
    await reportPost(reporter, post.id, 'violence');
    await reportPost(otherReporter, post.id, 'nudity');
    expect(await readReason(reporter)).toBe('spam');
    expect(await readReason(otherReporter)).toBe('nudity');
  });

  it('succeeds again once the post is gone', async () => {
    const reporter = createLearner();
    const post = await createPost();
    await reportPost(reporter, post.id, 'spam');
    await getTestDb().doc(`posts/${post.id}`).delete();

    await expect(reportPost(reporter, post.id, 'spam')).resolves.toBeUndefined();
  });

  it('takes a new report of a post that was deleted and shared again', async () => {
    const [author, reporter] = [createLearner(), createLearner()];
    const milestone = { shareId: 'again', content: 'Hangul!', learningLanguage: 'ko' };
    const { id } = await shareMilestone(author, milestone);
    await reportPost(reporter, id, 'spam');
    const readReport = () => readDocument(`reports/${reporter.learner.userId}_${id}`);
    const firstReport = await readReport();
    await deletePost(author, id);
    await shareMilestone(author, milestone);

    await reportPost(reporter, id, 'violence');
    await reportPost(reporter, id, 'other');
    const { createdAt, ...report } = (await readReport())!;
    expect(report).toEqual({
      id: `${reporter.learner.userId}_${id}`,
      reporterId: reporter.learner.userId,
      stepId: id,
      reportedUserId: author.learner.userId,
      reason: 'violence',
    });
    expect(createdAt.toMillis()).toBeGreaterThan(firstReport?.createdAt.toMillis());
  });

  it('does not give away that a post is there again when nobody may see it', async () => {
    const reporter = createLearner();
    const post = await createPost();
    await reportPost(reporter, post.id, 'spam');
    const reportPath = `reports/${reporter.learner.userId}_${post.id}`;
    const firstReport = await readDocument(reportPath);
    const later = new Date(Date.now() + 1000);
    await createPost({ id: post.id, userId: post.userId, createdAt: later, isPrivate: true });

    await expect(reportPost(reporter, post.id, 'violence')).resolves.toBeUndefined();
    expect(await readDocument(reportPath)).toEqual(firstReport);
  });

  it('works across a block', async () => {
    const reporter = createLearner();
    const { userId } = reporter.learner;
    const post = await createPost();
    await getTestDb()
      .doc(`blocks/${getBlockId(userId, post.userId)}`)
      .set({ blockerId: userId, blockedId: post.userId, createdAt: new Date() });

    await reportPost(reporter, post.id, 'bullying');
    expect(await readDocument(`reports/${userId}_${post.id}`)).toBeDefined();
  });

  it('is refused for an own post', async () => {
    const author = createLearner();
    const post = await createPost({ userId: author.learner.userId });

    await expect(reportPost(author, post.id, 'spam')).rejects.toMatchObject({
      code: 'invalid-request',
    });
    expect(await readDocument(`reports/${author.learner.userId}_${post.id}`)).toBeUndefined();
  });

  it('is refused for a post that the learner may not see', async () => {
    const reporter = createLearner();
    const [privatePost, ziriritPost] = await Promise.all([
      createPost({ isPrivate: true }),
      createZiriritPost(),
    ]);

    await Promise.all(
      [privatePost.id, ziriritPost.id, 'missing', '', 'a/b/c'].map((postId) =>
        expect(reportPost(reporter, postId, 'spam')).rejects.toMatchObject({ code: 'not-found' }),
      ),
    );
    expect(await readDocumentsWith([reporter.learner.userId])).toEqual({});
  });

  it('is refused while the data of the learner is being deleted', async () => {
    const reporter = createLearner();
    const post = await createPost();
    await getDeletionRef(reporter.db, reporter.learner.userId).set({ startedAt: new Date() });

    await expect(reportPost(reporter, post.id, 'spam')).rejects.toMatchObject({
      code: 'deletion-in-progress',
    });
  });
});
