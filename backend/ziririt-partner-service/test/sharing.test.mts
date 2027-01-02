import { FieldValue } from 'firebase-admin/firestore';
import { beforeEach, describe, expect, it } from 'vitest';
import { toPostId } from '../src/ids.mts';
import { sharePost } from '../src/sharing.mts';
import { getTestDb } from './support/emulator.mts';
import { breakAfterNextChange } from './support/interruptions.mts';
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

describe('the first share', () => {
  it('makes a profile, a journey and the post', async () => {
    const startedAt = new Date();
    const post = await share(mina, {
      content: '  I can read Hangul now! ',
      displayName: ' Mina Kim ',
    });
    const stored = await readEverythingOf(mina.userId);
    const [userPath, usernamePath, journeyPath, postPath] = Object.keys(stored);
    const now = expect.any(Date);
    const username = expect.stringMatching(/^[a-z]+_[a-z]+_[a-z]+$/);
    const journeyId = journeyPath.replace('journeys/', '');

    expect(Object.keys(stored)).toHaveLength(4);
    expect(stored[userPath]).toEqual({
      id: mina.userId,
      username,
      isUsernameChosen: false,
      displayName: 'Mina Kim',
      displayNameLower: 'mina kim',
      interests: [],
      isPrivate: false,
      followersCount: 0,
      followingCount: 0,
      journeysCount: 1,
      stepsCount: 1,
      createdAt: now,
      updatedAt: now,
    });
    expect(usernamePath).toBe(`usernames/${stored[userPath].username}`);
    expect(stored[usernamePath]).toEqual({ userId: mina.userId, createdAt: now });
    expect(stored[journeyPath]).toEqual({
      id: journeyId,
      userId: mina.userId,
      title: 'Learning Korean',
      titleLower: 'learning korean',
      category: 'learning',
      community: 'language-learning',
      isPrivate: false,
      stepsCount: 1,
      lastStepAt: stored[postPath].happenedAt,
      createdAt: now,
      updatedAt: now,
    });
    expect(stored[postPath]).toEqual({
      id: post.id,
      userId: mina.userId,
      journeyId,
      journeyTitle: 'Learning Korean',
      journeyCategory: 'learning',
      journeyCommunity: 'language-learning',
      source: 'woojoolearn',
      learningLanguage: 'ko',
      content: 'I can read Hangul now!',
      mediaFiles: [],
      hashtags: [],
      moment: null,
      isMilestone: false,
      isPrivate: false,
      isStepPrivate: false,
      likesCount: 0,
      commentsCount: 0,
      happenedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    expect(stored[postPath].createdAt.getTime()).toBeGreaterThanOrEqual(startedAt.getTime());
    expect(post).toEqual({
      type: 'ziririt',
      id: postPath.replace('posts/', ''),
      author: { userId: mina.userId, displayName: 'Mina Kim' },
      content: 'I can read Hangul now!',
      photoUrls: [],
      learningLanguage: 'ko',
      journeyTitle: 'Learning Korean',
      tags: [],
      isMilestone: false,
      createdAt: stored[postPath].createdAt.toISOString(),
      reactionsCount: 0,
      isReactedByMe: false,
      isMine: true,
    });
  });

  it('stores nothing that leads back to the login', async () => {
    await share(mina, { displayName: 'Mina' });

    const stored = JSON.stringify(await readEverythingOf(mina.userId));
    expect(stored).not.toContain(mina.partnerUserId);
    expect(stored).not.toContain('@');
    expect(await readStored(`users/${mina.userId}/private/account`)).toBeUndefined();
  });

  it('marks every id, so that the rules can keep apps from using one', async () => {
    await share(mina);

    const { journeyId, ...post } = Object.values(await readEverythingOf(mina.userId))[3];
    [mina.userId, journeyId, post.id].forEach((id) => expect(id).toMatch(/^wjl_[0-9a-f]{32}$/));
  });

  it('shows the made-up username of somebody without a name', async () => {
    const { author } = await share(mina);
    const user = await readStored(`users/${mina.userId}`);

    expect(author.displayName).toBe(user?.username);
    expect(user).not.toHaveProperty('displayName');
    expect(user?.displayNameLower).toBe(user?.username);
  });
});

describe('what the app says about a post', () => {
  const said = {
    kind: 'level',
    tags: ['30-day-challenge', 'beginner'],
    data: { level: 3, course: 'ko-basics' },
    isMilestone: true,
  };

  it('is stored and given back', async () => {
    const post = await share(mina, said);

    expect(post).toMatchObject({ ...said, learningLanguage: 'ko' });
    expect(await readStored(`posts/${post.id}`)).toMatchObject({
      learningLanguage: 'ko',
      partnerKind: 'level',
      partnerTags: ['30-day-challenge', 'beginner'],
      partnerData: { level: 3, course: 'ko-basics' },
      isMilestone: true,
    });
  });

  it('is left out where nothing was said, and is then no milestone', async () => {
    const post = await share(mina);
    const stored = await readStored(`posts/${post.id}`);

    ['kind', 'data'].forEach((field) => expect(post).not.toHaveProperty(field));
    ['partnerKind', 'partnerTags', 'partnerData'].forEach((field) =>
      expect(stored).not.toHaveProperty(field),
    );
    expect(post.tags).toEqual([]);
    expect([post.isMilestone, stored?.isMilestone]).toEqual([false, false]);
    expect(await share(mina, { isMilestone: false })).toMatchObject({ isMilestone: false });
  });

  it('is left out too when it is an empty list of tags', async () => {
    const post = await share(mina, { tags: [] });

    expect(post.tags).toEqual([]);
    expect(await readStored(`posts/${post.id}`)).not.toHaveProperty('partnerTags');
  });

  it('belongs to that post alone', async () => {
    await share(mina, said);
    const next = await share(mina, { kind: 'streak' });

    expect(next).toMatchObject({ kind: 'streak', tags: [], isMilestone: false });
    expect(next).not.toHaveProperty('data');
  });
});

describe('later shares', () => {
  it('are counted in the journey of their language', async () => {
    await share(mina, { learningLanguage: 'ko' });
    await share(mina, { learningLanguage: 'pt-br' });
    await share(mina, { learningLanguage: 'KO' });
    await share(mina, { learningLanguage: 'pt-BR' });
    await share(mina, { learningLanguage: 'ko' });

    expect(await readCountsOf(mina.userId)).toEqual({
      user: { journeys: 2, steps: 5 },
      usernames: 1,
      journeys: [
        ['Learning Brazilian Portuguese', 2],
        ['Learning Korean', 3],
      ],
      posts: 5,
    });
  });

  it('move the date of the last step, but never back', async () => {
    await share(mina);
    const journeyPath = Object.keys(await readEverythingOf(mina.userId))[2];

    const { createdAt } = await share(mina);
    expect((await readStored(journeyPath))?.lastStepAt).toEqual(new Date(createdAt));

    const aMinuteAhead = new Date(Date.now() + 60_000);
    await getTestDb().doc(journeyPath).update({ lastStepAt: aMinuteAhead });
    await share(mina);
    expect((await readStored(journeyPath))?.lastStepAt).toEqual(aMinuteAhead);
  });

  it('change the name only when they bring another one', async () => {
    await share(mina, { displayName: 'Mina' });
    const { updatedAt } = (await readStored(`users/${mina.userId}`))!;

    expect((await share(mina)).author.displayName).toBe('Mina');
    expect((await share(mina, { displayName: 'Mina' })).author.displayName).toBe('Mina');
    expect(await readStored(`users/${mina.userId}`)).toMatchObject({ updatedAt });

    expect((await share(mina, { displayName: 'MINA K' })).author.displayName).toBe('MINA K');
    expect(await readStored(`users/${mina.userId}`)).toMatchObject({
      displayName: 'MINA K',
      displayNameLower: 'mina k',
    });
  });

  it('keep what Ziririt counts and stores about the person', async () => {
    await share(mina);
    await getTestDb()
      .doc(`users/${mina.userId}`)
      .update({ followersCount: 3, bio: 'Added by hand' });
    await share(mina);

    expect(await readStored(`users/${mina.userId}`)).toMatchObject({
      followersCount: 3,
      bio: 'Added by hand',
      stepsCount: 2,
    });
  });

  it('stay hidden in a journey that was made private', async () => {
    await share(mina);
    const journeyPath = Object.keys(await readEverythingOf(mina.userId))[2];
    await getTestDb().doc(journeyPath).update({ isPrivate: true });
    const { id } = await share(mina);

    expect(await readStored(`posts/${id}`)).toMatchObject({
      isPrivate: true,
      isStepPrivate: false,
    });
  });
});

describe('the community', () => {
  const readCommunities = async (postId: string) => {
    const post = (await readStored(`posts/${postId}`))!;
    const journey = (await readStored(`journeys/${post.journeyId}`))!;
    return { ofJourney: journey.community, ofPost: post.journeyCommunity };
  };

  /** What somebody does by hand, or how a journey is from before there were communities. */
  const shareAndChangeJourney = async (community: string | null | FieldValue) => {
    const { id } = await share(mina);
    const { journeyId } = (await readStored(`posts/${id}`))!;
    await getTestDb().doc(`journeys/${journeyId}`).update({ community });
  };

  const LANGUAGE_LEARNING = { ofJourney: 'language-learning', ofPost: 'language-learning' };

  it('is the one of the app, for every journey and every post', async () => {
    for (const overrides of [
      { learningLanguage: 'ko' },
      { learningLanguage: 'ko' },
      { learningLanguage: 'ja' },
      { journey: { key: 'games', title: 'My games', category: 'other' } },
    ]) {
      const { id } = await share(mina, overrides);
      expect(await readCommunities(id)).toEqual(LANGUAGE_LEARNING);
    }
  });

  it.each([
    ['is missing', FieldValue.delete()],
    ['is null', null],
  ])('comes with the next post where it %s', async (_name, community) => {
    await shareAndChangeJourney(community);
    const { id } = await share(mina);

    expect(await readCommunities(id)).toEqual(LANGUAGE_LEARNING);
  });

  it('is saved on the journey and the post at once, or on neither', async () => {
    await shareAndChangeJourney(FieldValue.delete());
    const ctx = { ...mina, db: breakAfterNextChange(mina.db) };
    const request = { shareId: 'level-1', content: 'Level 1', learningLanguage: 'ko' };
    await expect(sharePost(ctx, request)).rejects.toThrow('connection lost');

    expect(await readCommunities(toPostId(mina.learner, 'level-1'))).toEqual(LANGUAGE_LEARNING);
  });

  it('is the one that the journey is in, also when that is another one', async () => {
    await shareAndChangeJourney('game');
    const { id } = await share(mina);

    expect(await readCommunities(id)).toEqual({ ofJourney: 'game', ofPost: 'game' });
  });
});

it('is refused while the data of the learner is being deleted', async () => {
  await getTestDb().doc(`partnerDeletions/${mina.userId}`).set({ startedAt: new Date() });

  expect(await mina.call('POST', '/posts', shareRequest())).toEqual({
    status: 409,
    body: { error: { code: 'deletion-in-progress', message: expect.any(String) } },
  });
  expect(await readEverythingOf(mina.userId)).toEqual({});
});
