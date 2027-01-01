import { describe, expect, it } from 'vitest';
import { blockPerson, listBlocks, unblockPerson } from '../src/blocks.mts';
import { getBlockId, getDeletionRef, type PartnerContext } from '../src/partnerContext.mts';
import { followInApp } from './support/appActions.mts';
import { createLearner, createPost, createZiriritUser, getTestDb } from './support/emulator.mts';
import { readDocument, readDocumentsWith, readPaths } from './support/storedDocuments.mts';
import { runEveryTransactionTwice } from './support/interruptions.mts';

/** A learner who has a profile, because they shared something. */
const createSharingLearner = async (): Promise<PartnerContext> => {
  const sharer = createLearner();
  await createPost({ userId: sharer.learner.userId });
  return sharer;
};

const readCounts = async (userId: string) => {
  const { followingCount, followersCount } = (await readDocument(`users/${userId}`))!;
  return { followingCount, followersCount };
};

const findFollowsOf = (userId: string): Promise<string[]> =>
  readPaths(getTestDb().collection('follows').where('followerId', '==', userId));

describe('blocking a person', () => {
  it('stores the block of the app, and makes no profile', async () => {
    const blocker = createLearner();
    const { userId } = blocker.learner;
    const person = await createZiriritUser();

    await blockPerson(blocker, person.id);
    expect(await readDocumentsWith([userId])).toEqual({
      [`blocks/${getBlockId(userId, person.id)}`]: {
        blockerId: userId,
        blockedId: person.id,
        createdAt: expect.anything(),
      },
    });
  });

  it('ends the follows between the two, and only those', async () => {
    const blocker = await createSharingLearner();
    const { userId } = blocker.learner;
    const [person, friend] = await Promise.all([createZiriritUser(), createZiriritUser()]);
    await followInApp(userId, person.id);
    await followInApp(person.id, userId);
    await followInApp(friend.id, userId);
    await followInApp(person.id, friend.id);

    await Promise.all(Array.from({ length: 4 }, () => blockPerson(blocker, person.id)));
    await blockPerson(blocker, person.id);
    expect(await findFollowsOf(userId)).toEqual([]);
    expect(await findFollowsOf(person.id)).toEqual([`follows/${person.id}_${friend.id}`]);
    expect(await readCounts(userId)).toEqual({ followingCount: 0, followersCount: 1 });
    expect(await readCounts(person.id)).toEqual({ followingCount: 1, followersCount: 0 });
    expect(await readCounts(friend.id)).toEqual({ followingCount: 1, followersCount: 1 });
  });

  it.each([
    ['the learner follows the other', true],
    ['the other follows the learner', false],
  ])('lowers the right counts once when only %s', async (_name, isLearnerFollowing) => {
    const blocker = await createSharingLearner();
    const { userId } = blocker.learner;
    const person = await createZiriritUser();
    const follow = isLearnerFollowing ? [userId, person.id] : [person.id, userId];
    await followInApp(follow[0], follow[1]);
    const counts = { followingCount: 5, followersCount: 5 };
    await Promise.all(
      [userId, person.id].map((id) => getTestDb().doc(`users/${id}`).update(counts)),
    );

    await blockPerson({ ...blocker, db: runEveryTransactionTwice(blocker.db) }, person.id);
    const following = { followingCount: 4, followersCount: 5 };
    const followed = { followingCount: 5, followersCount: 4 };
    expect(await readCounts(userId)).toEqual(isLearnerFollowing ? following : followed);
    expect(await readCounts(person.id)).toEqual(isLearnerFollowing ? followed : following);
  });

  it('is refused for oneself and for somebody who does not exist', async () => {
    const blocker = await createSharingLearner();
    const { userId } = blocker.learner;
    await getTestDb().doc(`users/${userId}/private/account`).set({ email: null });

    await expect(blockPerson(blocker, userId)).rejects.toMatchObject({ code: 'invalid-request' });
    await Promise.all(
      ['missing', '', `${userId}/private/account`, `${userId}/private`].map((id) =>
        expect(blockPerson(blocker, id)).rejects.toMatchObject({ code: 'not-found' }),
      ),
    );
    expect((await listBlocks(blocker)).people).toEqual([]);
  });

  it('succeeds again after the other deleted their account', async () => {
    const blocker = createLearner();
    const person = await createZiriritUser();
    await blockPerson(blocker, person.id);
    await getTestDb().doc(`users/${person.id}`).delete();

    await expect(blockPerson(blocker, person.id)).resolves.toBeUndefined();
  });

  it('is refused while the data of the learner is being deleted', async () => {
    const blocker = createLearner();
    const person = await createZiriritUser();
    await getDeletionRef(blocker.db, blocker.learner.userId).set({ startedAt: new Date() });

    await expect(blockPerson(blocker, person.id)).rejects.toMatchObject({
      code: 'deletion-in-progress',
    });
    expect((await listBlocks(blocker)).people).toEqual([]);
  });
});

describe('unblocking a person', () => {
  it('removes the own block only, and brings no follow back', async () => {
    const [blocker, person] = await Promise.all([createSharingLearner(), createSharingLearner()]);
    const [blockerId, personId] = [blocker, person].map(({ learner }) => learner.userId);
    await followInApp(blockerId, personId);
    await blockPerson(blocker, personId);
    await blockPerson(person, blockerId);

    await unblockPerson(blocker, personId);
    await unblockPerson(blocker, personId);
    expect(await readDocument(`blocks/${getBlockId(blockerId, personId)}`)).toBeUndefined();
    expect(await readDocument(`blocks/${getBlockId(personId, blockerId)}`)).toBeDefined();
    expect(await findFollowsOf(blockerId)).toEqual([]);
  });

  it('does nothing for somebody who is not blocked', async () => {
    const learner = createLearner();

    await Promise.all(
      ['missing', '', 'a/b', 'a/b/c'].map((userId) =>
        expect(unblockPerson(learner, userId)).resolves.toBeUndefined(),
      ),
    );
  });
});

describe('the list of blocked people', () => {
  it('has the names that others see, the last blocked first', async () => {
    const blocker = createLearner();
    const withoutName = await createZiriritUser({ displayName: undefined });
    const withPicture = await createZiriritUser({
      displayName: 'Mina',
      avatarUrl: 'https://example.com/mina.png',
    });
    const learner = await createSharingLearner();
    const learnerProfile = await readDocument(`users/${learner.learner.userId}`);
    await blockPerson(blocker, withoutName.id);
    await blockPerson(blocker, withPicture.id);
    await blockPerson(blocker, learner.learner.userId);

    expect(await listBlocks(blocker)).toEqual({
      people: [
        { userId: learner.learner.userId, displayName: learnerProfile?.displayName },
        {
          userId: withPicture.id,
          displayName: 'Mina',
          avatarUrl: 'https://example.com/mina.png',
        },
        { userId: withoutName.id, displayName: withoutName.username },
      ],
    });
  });

  it('leaves out deleted accounts and people who blocked the learner', async () => {
    const blocker = await createSharingLearner();
    const other = await createSharingLearner();
    const person = await createZiriritUser();
    await blockPerson(other, blocker.learner.userId);
    await blockPerson(blocker, person.id);
    await getTestDb().doc(`users/${person.id}`).delete();

    expect(await listBlocks(blocker)).toEqual({ people: [] });
  });
});
