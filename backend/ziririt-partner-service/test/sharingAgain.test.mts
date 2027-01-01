import { beforeEach, describe, expect, it } from 'vitest';
import { getTestDb } from './support/emulator.mts';
import {
  createTestApp,
  share,
  shareRequest,
  signIn,
  type SignedInLearner,
} from './support/partnerApi.mts';
import { readCountsOf, readEverythingOf, readStored } from './support/stored.mts';

const app = createTestApp();
let mina: SignedInLearner;

beforeEach(async () => {
  mina = await signIn(app);
});

const ONE_POST = {
  user: { journeys: 1, steps: 1 },
  usernames: 1,
  journeys: [['Learning Korean', 1]],
  posts: 1,
};

describe('the same share id again', () => {
  it('gives the stored post and changes nothing', async () => {
    const post = await share(mina, { shareId: 'level-1', displayName: 'Mina' });
    await getTestDb().doc(`posts/${post.id}`).update({ likesCount: 2 });
    await getTestDb().doc(`posts/${post.id}/likes/${mina.userId}`).set({ userId: mina.userId });
    const stored = await readEverythingOf(mina.userId);
    const again = await share(mina, {
      shareId: 'level-1',
      content: 'Other words',
      learningLanguage: 'ja',
      displayName: 'Another name',
    });

    expect(again).toEqual({ ...post, reactionsCount: 2, isReactedByMe: true });
    expect(await readEverythingOf(mina.userId)).toEqual(stored);
  });

  it('means another post for another learner', async () => {
    const jun = await signIn(app);
    const ofMina = await share(mina, { shareId: 'level-1', content: 'By Mina' });
    const ofJun = await share(jun, { shareId: 'level-1', content: 'By Jun' });

    expect(ofJun.id).not.toBe(ofMina.id);
    expect(ofJun).toMatchObject({ content: 'By Jun', author: { userId: jun.userId } });
    expect(await readCountsOf(mina.userId)).toEqual(ONE_POST);
    expect(await readCountsOf(jun.userId)).toEqual(ONE_POST);
  });
});

describe('at the same time', () => {
  it('the same first share is saved once', async () => {
    const posts = await Promise.all(
      Array.from({ length: 6 }, () => share(mina, { shareId: 'level-1' })),
    );

    posts.forEach((post) => expect(post).toEqual(posts[0]));
    expect(await readCountsOf(mina.userId)).toEqual(ONE_POST);
  });

  it('different first shares make one profile and count every post', async () => {
    const languages = ['ko', 'ja', 'ko', 'ja', 'ko', 'ko'];
    const posts = await Promise.all(
      languages.map((learningLanguage) => share(mina, { learningLanguage })),
    );

    expect(new Set(posts.map(({ id }) => id)).size).toBe(6);
    expect(await readCountsOf(mina.userId)).toEqual({
      user: { journeys: 2, steps: 6 },
      usernames: 1,
      journeys: [
        ['Learning Japanese', 2],
        ['Learning Korean', 4],
      ],
      posts: 6,
    });
  });
});

describe('after the post was deleted', () => {
  it('shares it as a new one', async () => {
    const { id } = await share(mina, { shareId: 'level-1' });
    expect(await mina.call('DELETE', `/posts/${id}`)).toEqual({ status: 204, body: null });

    expect(await share(mina, { shareId: 'level-1' })).toMatchObject({ id, isMine: true });
    expect(await readCountsOf(mina.userId)).toEqual(ONE_POST);
  });

  it('first ends a deletion that stopped halfway', async () => {
    const { id } = await share(mina, { shareId: 'level-1', content: 'The old one' });
    // What is left when the service stops in the middle of a deletion.
    const stored = await readEverythingOf(mina.userId);
    const journeyPath = Object.keys(stored)[2];
    const db = getTestDb();
    await db
      .batch()
      .update(db.doc(`posts/${id}`), { isPrivate: true, isStepPrivate: true, likesCount: 1 })
      .set(db.doc(`posts/${id}/likes/somebody`), { userId: 'somebody' })
      .update(db.doc(journeyPath), { stepsCount: 0, lastStepAt: null })
      .update(db.doc(`users/${mina.userId}`), { stepsCount: 0 })
      .commit();

    const post = await share(mina, { shareId: 'level-1', content: 'The new one' });

    expect(post).toMatchObject({ id, content: 'The new one', reactionsCount: 0 });
    expect(await readStored(`posts/${id}`)).toMatchObject({
      isPrivate: false,
      isStepPrivate: false,
      likesCount: 0,
    });
    expect(await readStored(`posts/${id}/likes/somebody`)).toBeUndefined();
    expect(await readCountsOf(mina.userId)).toEqual(ONE_POST);
  });
});

describe('somebody else took the id before', () => {
  const foreign = { userId: 'a-ziririt-user', isPrivate: false, content: 'Not by Mina' };
  const serverError = {
    status: 500,
    body: { error: { code: 'server-error', message: 'Something went wrong' } },
  };

  const findIds = async (): Promise<{ postId: string; journeyId: string }> => {
    const { id: postId } = await share(mina, { shareId: 'level-1' });
    const { journeyId } = (await readStored(`posts/${postId}`))!;
    await mina.call('DELETE', '/me');
    expect(await readEverythingOf(mina.userId)).toEqual({});
    return { postId, journeyId };
  };

  it.each([
    ['of another author', foreign],
    ['without the mark of the partner app', { ...foreign, userId: 'mina' }],
  ])('neither shows nor changes a post %s', async (_name, post) => {
    const { postId } = await findIds();
    const squatted = post.userId === 'mina' ? { ...post, userId: mina.userId } : post;
    await getTestDb().doc(`posts/${postId}`).set(squatted);

    expect(await mina.call('POST', '/posts', shareRequest({ shareId: 'level-1' }))).toEqual(
      serverError,
    );
    expect(await readStored(`posts/${postId}`)).toEqual(squatted);
    expect(await readStored(`users/${mina.userId}`)).toBeUndefined();
  });

  it('puts nothing in a journey of somebody else', async () => {
    const { journeyId } = await findIds();
    const journey = { userId: 'a-ziririt-user', title: 'Mine', isPrivate: false, stepsCount: 7 };
    await getTestDb().doc(`journeys/${journeyId}`).set(journey);

    expect(await mina.call('POST', '/posts', shareRequest())).toEqual(serverError);
    expect(await readStored(`journeys/${journeyId}`)).toEqual(journey);
    expect(await readEverythingOf(mina.userId)).toEqual({});

    // The other languages are not touched by it.
    expect(await share(mina, { learningLanguage: 'ja' })).toMatchObject({ isMine: true });
  });
});
