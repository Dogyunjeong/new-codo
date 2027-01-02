import { randomUUID } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { deletePost } from '../src/deletion.mts';
import { createZiriritPost, likeInApp } from './support/appActions.mts';
import { createPost, createZiriritUser } from './support/emulator.mts';
import { breakAfterNextChange } from './support/interruptions.mts';
import { createTestApp, share, signIn, type SignedInLearner } from './support/partnerApi.mts';
import { readEverythingOf } from './support/stored.mts';
import { readDocumentsWith } from './support/storedDocuments.mts';

const app = createTestApp();
let mina: SignedInLearner;
let jun: SignedInLearner;

beforeEach(async () => {
  [mina, jun] = await Promise.all([signIn(app), signIn(app)]);
});

const NO_POST = {
  status: 404,
  body: { error: { code: 'not-found', message: 'There is no such post' } },
};

const getPost = (learner: SignedInLearner, postId: string) =>
  learner.call('GET', `/posts/${postId}`);

describe('a post that the learner may see', () => {
  it('looks the same as in the list, for its author and for others', async () => {
    const post = await share(mina, {
      learningLanguage: 'ko',
      journey: { key: 'streaks', title: 'My streaks' },
      kind: 'streak',
      tags: ['seven-days', 'beginner'],
      data: { days: 7 },
      isMilestone: true,
      displayName: 'Mina',
    });
    await likeInApp((await createZiriritUser()).id, post.id);
    await jun.call('PUT', `/posts/${post.id}/reaction`);

    const ofMina = { ...post, reactionsCount: 2, isMine: true, isReactedByMe: false };
    const ofJun = { ...post, reactionsCount: 2, isMine: false, isReactedByMe: true };
    expect(await getPost(mina, post.id)).toEqual({ status: 200, body: ofMina });
    expect(await getPost(jun, post.id)).toEqual({ status: 200, body: ofJun });
    expect((await jun.call('GET', '/posts?limit=1')).body.posts).toEqual([ofJun]);
  });

  it('has no more than what was given', async () => {
    const { id } = await share(mina);

    expect(Object.keys((await getPost(jun, id)).body).sort()).toEqual([
      'author',
      'content',
      'createdAt',
      'id',
      'isMilestone',
      'isMine',
      'isReactedByMe',
      'journeyTitle',
      'learningLanguage',
      'photoUrls',
      'reactionsCount',
      'tags',
      'type',
    ]);
    // Only looking makes no profile.
    expect(await readEverythingOf(jun.userId)).toEqual({});
  });
});

describe('there is no such post', () => {
  it('when it is private, from elsewhere, or not there', async () => {
    const posts = await Promise.all([
      createPost({ isPrivate: true }),
      createPost({ isPrivate: true, isStepPrivate: true }),
      createPost({ source: 'another-app' }),
      createZiriritPost(),
      createZiriritPost({ isPrivate: true }),
      // Their own, but also private or from Ziririt.
      createPost({ userId: mina.userId, isPrivate: true }),
      createZiriritPost({ userId: mina.userId }),
    ]);

    for (const id of [...posts.map((post) => post.id), randomUUID(), 'missing']) {
      expect(await getPost(mina, id)).toEqual(NO_POST);
    }
  });

  it.each([
    ['who blocked the learner', () => jun.call('PUT', `/blocks/${mina.userId}`)],
    ['whom the learner blocked', () => mina.call('PUT', `/blocks/${jun.userId}`)],
  ])('when it is of somebody %s, until they unblock them', async (_name, block) => {
    const ofMina = await share(mina);
    const ofJun = await share(jun);
    expect((await block()).status).toBe(204);

    expect(await getPost(mina, ofJun.id)).toEqual(NO_POST);
    expect(await getPost(jun, ofMina.id)).toEqual(NO_POST);
    expect(await getPost(mina, ofMina.id)).toMatchObject({ status: 200 });
    expect(await getPost(await signIn(app), ofJun.id)).toMatchObject({ status: 200 });

    await jun.call('DELETE', `/blocks/${mina.userId}`);
    await mina.call('DELETE', `/blocks/${jun.userId}`);
    expect(await getPost(mina, ofJun.id)).toMatchObject({ status: 200 });
    expect(await getPost(jun, ofMina.id)).toMatchObject({ status: 200 });
  });

  it('when it was deleted, or its deletion broke off', async () => {
    const [deleted, hidden] = [await share(mina), await share(mina)];
    await mina.call('DELETE', `/posts/${deleted.id}`);
    const ctx = { ...mina, db: breakAfterNextChange(mina.db) };
    await expect(deletePost(ctx, hidden.id)).rejects.toThrow('connection lost');
    expect(Object.keys(await readDocumentsWith([hidden.id]))).toEqual([`posts/${hidden.id}`]);

    for (const { id } of [deleted, hidden]) {
      expect(await getPost(mina, id)).toEqual(NO_POST);
      expect(await getPost(jun, id)).toEqual(NO_POST);
    }
  });
});
