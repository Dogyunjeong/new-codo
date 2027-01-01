import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { describe, expect, it } from 'vitest';
import type { EmulatorUser } from '../support/emulatorUser.mts';
import { setUpEmulatorUsers } from '../support/emulatorUsers.mts';
import { createJourneyWithStep, stepRequest } from '../support/journeyWithStep.mts';
import { readStoredUser } from '../support/storedUser.mts';

const createUsers = setUpEmulatorUsers();
const permissionDenied = { code: 'permission-denied' };

/** Ids of every step and journey a reader can find by any route. */
const findVisibleIds = async (
  reader: EmulatorUser,
  owner: EmulatorUser,
  hashtag: string,
): Promise<string[]> => {
  const [forYou, following, category, explore, search, byUser, journeys] = await Promise.all([
    reader.feed.getForYouStories(),
    reader.feed.getFollowingStories(),
    reader.feed.getCategoryFeed('health'),
    reader.feed.getExplore(),
    reader.feed.search(hashtag),
    reader.posts.getStepsByUser(owner.uid),
    reader.profiles.getJourneySummaries(owner.uid),
  ]);

  return [
    ...forYou.stories,
    ...following.stories,
    ...category.steps,
    ...explore.popularSteps,
    ...explore.journeys,
    ...search.steps,
    ...byUser,
    ...journeys,
  ].map(({ id }) => id);
};

describe.concurrent('privacy', () => {
  it('hides a private journey and its steps from others, and shows them to the owner', async () => {
    const [owner, reader] = await createUsers('owner', 'reader');
    const hashtag = `tag${owner.uid}`.toLowerCase();
    const { journeyId, step } = await createJourneyWithStep(owner, {
      isPrivate: true,
      hashtags: [hashtag],
    });
    await reader.profiles.followUser(owner.uid);

    const visibleIds = await findVisibleIds(reader, owner, hashtag);
    expect(visibleIds).not.toContain(step.id);
    expect(visibleIds).not.toContain(journeyId);
    await Promise.all([
      expect(reader.posts.getStep(step.id)).rejects.toMatchObject(permissionDenied),
      expect(reader.posts.getJourneySteps(journeyId)).rejects.toMatchObject(permissionDenied),
      expect(reader.profiles.getJourneySummary(journeyId)).rejects.toMatchObject(permissionDenied),
      expect(reader.comments.getComments(step.id)).rejects.toMatchObject(permissionDenied),
      expect(reader.comments.addComment(step.id, 'Hi')).rejects.toMatchObject(permissionDenied),
      expect(reader.reactions.setStepLiked(step.id, true)).rejects.toMatchObject(permissionDenied),
    ]);

    expect((await owner.posts.getJourneySteps(journeyId)).map(({ id }) => id)).toEqual([step.id]);
    expect((await owner.posts.getStepsByUser(owner.uid)).map(({ id }) => id)).toEqual([step.id]);
    expect(await owner.profiles.getJourneySummaries(owner.uid)).toMatchObject([{ id: journeyId }]);
  });

  it('hides the steps of a journey made private, and shows them again when made public', async () => {
    const [owner, reader] = await createUsers('owner', 'reader');
    const hashtag = `tag${owner.uid}`.toLowerCase();
    const { journeyId, step } = await createJourneyWithStep(owner, { hashtags: [hashtag] });
    const newestStep = await owner.posts.createStep(stepRequest(journeyId));
    expect(await findVisibleIds(reader, owner, hashtag)).toContain(step.id);

    await owner.profiles.updateJourney(journeyId, { isPrivate: true });
    const visibleIds = await findVisibleIds(reader, owner, hashtag);
    expect(visibleIds).not.toContain(step.id);
    expect(visibleIds).not.toContain(newestStep.id);
    expect(await reader.posts.getStepsByUser(owner.uid)).toEqual([]);
    await expect(reader.posts.getStep(step.id)).rejects.toMatchObject(permissionDenied);

    await owner.profiles.updateJourney(journeyId, {
      isPrivate: false,
      title: 'Evening walks',
      category: 'mindfulness',
    });
    const steps = await reader.posts.getJourneySteps(journeyId);
    expect(steps).toHaveLength(2);
    expect(steps[0].journey).toMatchObject({ title: 'Evening walks', category: 'mindfulness' });
    const storedPost = await getDoc(doc(reader.db, 'posts', step.id));
    expect(storedPost.data()).toMatchObject({
      journeyTitle: 'Evening walks',
      journeyCategory: 'mindfulness',
      isPrivate: false,
    });
  });

  it('deletes a journey with all its steps and lowers the counts', async () => {
    const [owner, reader] = await createUsers('owner', 'reader');
    const { journeyId, step } = await createJourneyWithStep(owner);
    await owner.posts.createStep(stepRequest(journeyId));
    await reader.reactions.setStepLiked(step.id, true);
    await reader.comments.addComment(step.id, 'Nice');

    await owner.profiles.deleteJourney(journeyId);
    expect(await reader.profiles.getJourneySummary(journeyId)).toBeNull();
    expect(await reader.posts.getStep(step.id)).toBeNull();
    expect(await owner.posts.getStepsByUser(owner.uid)).toEqual([]);
    expect(await readStoredUser(owner)).toMatchObject({
      stepsCount: 0,
      journeysCount: 0,
    });
  });

  it('keeps the email out of the public profile and readable only by its owner', async () => {
    const [owner, reader] = await createUsers('owner', 'reader');
    const publicProfile = await getDoc(doc(reader.db, 'users', owner.uid));
    expect(JSON.stringify(publicProfile.data())).not.toContain(owner.email);

    const accountOf = (viewer: EmulatorUser) =>
      getDoc(doc(viewer.db, 'users', owner.uid, 'private', 'account'));
    expect((await accountOf(owner)).data()?.email).toBe(owner.email);
    await expect(accountOf(reader)).rejects.toMatchObject(permissionDenied);
  });

  it('refuses counts changed by hand', async () => {
    const [owner, reader] = await createUsers('owner', 'reader');
    const { journeyId, step } = await createJourneyWithStep(owner);
    const forge = (user: EmulatorUser, path: string, changes: Record<string, number>) =>
      expect(updateDoc(doc(user.db, path), changes)).rejects.toMatchObject(permissionDenied);

    await Promise.all([
      forge(reader, `posts/${step.id}`, { likesCount: 1 }),
      forge(owner, `posts/${step.id}`, { likesCount: 1 }),
      forge(reader, `posts/${step.id}`, { commentsCount: 50 }),
      forge(reader, `users/${owner.uid}`, { followersCount: 1 }),
      forge(owner, `users/${owner.uid}`, { followersCount: 1000 }),
      forge(owner, `users/${owner.uid}`, { stepsCount: 1000 }),
      forge(owner, `journeys/${journeyId}`, { stepsCount: 1000 }),
    ]);
  });
});
