import { disableNetwork, doc, getDoc } from 'firebase/firestore';
import { describe, expect, it } from 'vitest';
import type { JourneyCategory } from '@base/shared-types';
import type { EmulatorUser } from '../support/emulatorUser.mts';
import { setUpEmulatorUsers } from '../support/emulatorUsers.mts';
import { createJourneyWithStep, stepRequest } from '../support/journeyWithStep.mts';

const createUsers = setUpEmulatorUsers();
const permissionDenied = { code: 'permission-denied' };

/** Long enough for its many reads and the minute the SDK waits when the emulator stream breaks. */
const EVERYWHERE_TIMEOUT_MS = 150_000;

const getCounts = async (user: EmulatorUser) => {
  const profile = await user.profiles.getProfile(user.uid);
  return [profile?.followingCount, profile?.followersCount];
};

/** More public steps than one load takes, spread over journeys to save them in parallel. */
const createManySteps = async (
  author: EmulatorUser,
  category: JourneyCategory,
  hashtag: string,
): Promise<void> => {
  await Promise.all(
    Array.from({ length: 12 }, async (_, index) => {
      const { journey } = await author.profiles.createJourney({
        title: `${hashtag} ${index}`,
        category,
      });
      await author.posts.createStep(stepRequest(journey.id, { hashtags: [hashtag] }));
      await author.posts.createStep(stepRequest(journey.id, { hashtags: [hashtag] }));
    }),
  );
};

describe.concurrent('reporting a step', () => {
  it('keeps the first report, also when it is sent twice at once', async () => {
    const [author, reporter] = await createUsers('author', 'reporter');
    const { step } = await createJourneyWithStep(author);

    await Promise.all([
      reporter.safety.reportStep(step.id, 'spam'),
      reporter.safety.reportStep(step.id, 'spam'),
    ]);
    await reporter.safety.reportStep(step.id, 'violence');

    const report = await getDoc(doc(reporter.db, 'reports', `${reporter.uid}_${step.id}`));
    expect(report.data()).toMatchObject({
      reporterId: reporter.uid,
      stepId: step.id,
      reportedUserId: author.uid,
      reason: 'spam',
    });
  });

  it('refuses an own, a missing and a private step', async () => {
    const [author, reporter] = await createUsers('author', 'reporter');
    const { step } = await createJourneyWithStep(author);
    const { step: privateStep } = await createJourneyWithStep(author, { isPrivate: true });

    await expect(author.safety.reportStep(step.id, 'spam')).rejects.toThrow('your own step');
    await expect(reporter.safety.reportStep('missing', 'spam')).rejects.toThrow('not found');
    await expect(reporter.safety.reportStep(privateStep.id, 'spam')).rejects.toMatchObject(
      permissionDenied,
    );
  });
});

describe.concurrent('blocking someone', () => {
  it('ends the follows both ways once, and does not bring them back', async () => {
    const [blocker, blocked] = await createUsers('blocker', 'blocked');
    await blocker.profiles.followUser(blocked.uid);
    await blocked.profiles.followUser(blocker.uid);

    await blocker.safety.blockUser(blocked.uid);
    await blocker.safety.blockUser(blocked.uid);
    expect(await getCounts(blocker)).toEqual([0, 0]);
    expect(await getCounts(blocked)).toEqual([0, 0]);
    expect(await blocker.profiles.getRelationship(blocked.uid)).toMatchObject({
      isFollowing: false,
      isFollowedBy: false,
      isBlockedByMe: true,
      isBlockingMe: false,
    });
    expect(await blocked.profiles.getRelationship(blocker.uid)).toMatchObject({
      isBlockedByMe: false,
      isBlockingMe: true,
    });
    expect((await blocker.profiles.getProfile(blocked.uid))?.userId).toBe(blocked.uid);
    expect((await blocked.profiles.getProfile(blocker.uid))?.userId).toBe(blocker.uid);

    await blocker.safety.unblockUser(blocked.uid);
    await blocker.safety.unblockUser(blocked.uid);
    expect(await blocked.profiles.getRelationship(blocker.uid)).toMatchObject({
      isFollowing: false,
      isBlockingMe: false,
    });
  });

  it.each(['blocker', 'blocked'])('ends a follow by the %s only', async (followerName) => {
    const [blocker, blocked] = await createUsers('blocker', 'blocked');
    const [follower, followed] =
      followerName === 'blocker' ? [blocker, blocked] : [blocked, blocker];
    await follower.profiles.followUser(followed.uid);

    await blocker.safety.blockUser(blocked.uid);
    expect(await getCounts(follower)).toEqual([0, 0]);
    expect(await getCounts(followed)).toEqual([0, 0]);
    expect(await blocker.profiles.getRelationship(blocked.uid)).toMatchObject({
      isFollowing: false,
      isFollowedBy: false,
    });
  });

  it('refuses follows, likes and comments both ways until the last block ends', async () => {
    const [first, second] = await createUsers('first', 'second');
    const { step: firstStep } = await createJourneyWithStep(first);
    const { step: secondStep } = await createJourneyWithStep(second);
    await first.safety.blockUser(second.uid);
    await second.safety.blockUser(first.uid);

    const reactTo = (reader: EmulatorUser, author: EmulatorUser, stepId: string) => [
      () => reader.profiles.followUser(author.uid),
      () => reader.reactions.setStepLiked(stepId, true),
      () => reader.comments.addComment(stepId, 'Hi'),
    ];
    const reactions = [
      ...reactTo(first, second, secondStep.id),
      ...reactTo(second, first, firstStep.id),
    ];
    const expectAllRefused = () =>
      Promise.all(
        reactions.map((react) => expect(react()).rejects.toMatchObject(permissionDenied)),
      );

    await expectAllRefused();
    await first.safety.unblockUser(second.uid);
    await expectAllRefused();
    expect(await first.posts.getStep(secondStep.id)).toBeNull();

    await second.safety.unblockUser(first.uid);
    await first.profiles.followUser(second.uid);
    await second.comments.addComment(firstStep.id, 'Hello again');
    expect((await first.posts.getStep(secondStep.id))?.id).toBe(secondStep.id);
  });

  it('works for someone who deleted their account, and refuses oneself', async () => {
    const [blocker, blocked] = await createUsers('blocker', 'blocked');
    await blocker.profiles.followUser(blocked.uid);
    await blocked.profiles.followUser(blocker.uid);
    await blocked.profiles.deleteProfile(blocked.uid);

    await blocker.safety.blockUser(blocked.uid);
    expect(await getCounts(blocker)).toEqual([0, 0]);
    expect(await blocker.safety.getBlockedUsers()).toEqual([]);
    await blocker.safety.unblockUser(blocked.uid);
    await expect(blocker.safety.blockUser(blocker.uid)).rejects.toThrow('yourself');
  });

  it('lists the blocked people to the blocker only, last blocked first', async () => {
    const [blocker, first, second] = await createUsers('blocker', 'first', 'second');
    await blocker.safety.blockUser(first.uid);
    await blocker.safety.blockUser(second.uid);

    const blockedUsers = await blocker.safety.getBlockedUsers();
    expect(blockedUsers.map(({ userId }) => userId)).toEqual([second.uid, first.uid]);
    expect(await first.safety.getBlockedUsers()).toEqual([]);
  });
});

describe.concurrent('what a block hides', () => {
  it('hides both people from each other everywhere, and from no one else', async () => {
    const [blocker, blocked, witness] = await createUsers('blocker', 'blocked', 'witness');
    const hashtag = `tag${witness.uid}`.toLowerCase();
    await Promise.all(
      [blocker, blocked].map((user) =>
        user.profiles.updateOwnProfile({ displayName: `Name ${user.uid}`, bio: '', interests: [] }),
      ),
    );
    const [ofBlocker, ofBlocked, ofWitness] = await Promise.all(
      [blocker, blocked, witness].map((user) =>
        createJourneyWithStep(user, { hashtags: [hashtag] }),
      ),
    );
    await Promise.all(
      [blocker, blocked].map(async (user) => {
        await user.profiles.followUser(witness.uid);
        await user.comments.addComment(ofWitness.step.id, 'Nice');
      }),
    );
    await witness.profiles.followUser(blocker.uid);
    await witness.profiles.followUser(blocked.uid);
    await blocker.reactions.setStepSaved(ofBlocked.step.id, true);
    await blocked.reactions.setStepSaved(ofBlocker.step.id, true);

    /** Everything of one person that a reader finds, by the place where they find it. */
    const findPlaces = async (
      reader: EmulatorUser,
      author: EmulatorUser,
      { journeyId, step }: typeof ofBlocker,
    ): Promise<string[]> => {
      const { feed, posts, profiles, comments } = reader;
      // One at a time: many queries at once can break the connection to the emulator.
      const explore = await feed.getExplore();
      const byHashtag = await feed.search(hashtag);
      const byName = await feed.search(`Name ${author.uid}`);
      const byTitle = await feed.search(`Morning runs ${author.uid}`);
      const idsByPlace: Record<string, (string | undefined)[]> = {
        forYou: (await feed.getForYouFeed()).steps.map(({ author: { userId } }) => userId),
        category: (await feed.getCategoryFeed('health')).steps.map(({ id }) => id),
        exploreSteps: explore.popularSteps.map(({ id }) => id),
        exploreJourneys: explore.journeys.map(({ id }) => id),
        searchSteps: byHashtag.steps.map(({ id }) => id),
        searchUsers: byName.users.map(({ userId }) => userId),
        searchJourneys: byTitle.journeys.map(({ id }) => id),
        comments: (await comments.getComments(ofWitness.step.id)).map(
          (comment) => comment.author.userId,
        ),
        followers: (await profiles.getFollowers(witness.uid)).map(({ userId }) => userId),
        following: (await profiles.getFollowing(witness.uid)).map(({ userId }) => userId),
        saved: (await posts.getSavedSteps()).map(({ id }) => id),
        stepsByUser: (await posts.getStepsByUser(author.uid)).map(({ id }) => id),
        stepsByJourney: (await posts.getStepsByJourney(journeyId)).map(({ id }) => id),
        journeys: (await profiles.getJourneySummaries(author.uid)).map(({ id }) => id),
        step: [(await posts.getStep(step.id))?.id],
        journey: [(await profiles.getJourneySummary(journeyId))?.id],
        oldPost: [(await posts.getPost(step.id)).post?.id],
        oldJourney: [(await profiles.getJourney(journeyId)).journey?.id],
        oldHomeFeed: (await feed.getHomeFeed(1, 50)).posts.map(({ id }) => id),
        oldTimeline: (await feed.getJourneyTimeline(journeyId)).posts.map(({ id }) => id),
        oldUserFeed: (await feed.getUserFeed(author.uid)).posts.map(({ id }) => id),
        oldHashtagFeed: (await feed.getHashtagFeed(hashtag)).posts.map(({ id }) => id),
      };
      const idsOfAuthor = [author.uid, journeyId, step.id];

      return Object.keys(idsByPlace).filter((place) =>
        idsByPlace[place].some((id) => id !== undefined && idsOfAuthor.includes(id)),
      );
    };

    // Other tests fill these with newer or more liked steps, so they may miss a visible one.
    const crowdedPlaces = ['forYou', 'category', 'exploreSteps', 'exploreJourneys', 'oldHomeFeed'];
    const certainPlaces = [
      'searchSteps',
      'searchUsers',
      'searchJourneys',
      'comments',
      'followers',
      'following',
      'saved',
      'stepsByUser',
      'stepsByJourney',
      'journeys',
      'step',
      'journey',
      'oldPost',
      'oldJourney',
      'oldTimeline',
      'oldUserFeed',
      'oldHashtagFeed',
    ];
    const withoutCrowded = (places: string[]) =>
      places.filter((place) => !crowdedPlaces.includes(place));

    expect(withoutCrowded(await findPlaces(blocker, blocked, ofBlocked))).toEqual(certainPlaces);

    await blocker.safety.blockUser(blocked.uid);
    expect(await findPlaces(blocker, blocked, ofBlocked)).toEqual([]);
    expect(await findPlaces(blocked, blocker, ofBlocker)).toEqual([]);
    expect(withoutCrowded(await findPlaces(witness, blocked, ofBlocked))).toEqual(
      certainPlaces.filter((place) => place !== 'saved'),
    );
    expect(withoutCrowded(await findPlaces(blocked, blocked, ofBlocked))).toEqual(
      certainPlaces.filter((place) => place !== 'saved'),
    );
    expect((await blocked.feed.getFollowingFeed()).steps.map(({ id }) => id)).toEqual([
      ofWitness.step.id,
    ]);
  }, EVERYWHERE_TIMEOUT_MS);

  it('loads on past the steps of a blocked person', async () => {
    const [quiet, loud, reader] = await createUsers('quiet', 'loud', 'reader');
    const hashtag = `tag${reader.uid}`.toLowerCase();
    const { journey } = await quiet.profiles.createJourney({
      title: `${hashtag} quiet`,
      category: 'career',
    });
    const step = await quiet.posts.createStep(stepRequest(journey.id, { hashtags: [hashtag] }));
    await createManySteps(loud, 'career', hashtag);
    expect((await reader.feed.search(hashtag)).steps.map(({ id }) => id)).not.toContain(step.id);

    await reader.safety.blockUser(loud.uid);
    const [search, careerFeed, explore, hashtagFeed] = await Promise.all([
      reader.feed.search(hashtag),
      reader.feed.getCategoryFeed('career'),
      reader.feed.getExplore(),
      reader.feed.getHashtagFeed(hashtag, 1, 5),
    ]);

    expect(search.steps.map(({ id }) => id)).toEqual([step.id]);
    expect(search.journeys.map(({ id }) => id)).toEqual([journey.id]);
    expect(careerFeed.steps.map(({ id }) => id)).toContain(step.id);
    expect(explore.journeys.length).toBeGreaterThan(0);
    expect(explore.journeys.every(({ userId }) => userId !== loud.uid)).toBe(true);
    expect(hashtagFeed.posts.map(({ id }) => id)).toEqual([step.id]);
  });

  it('fails offline instead of answering as if no one is blocked', async () => {
    const [author, reader] = await createUsers('author', 'reader');
    await createJourneyWithStep(author);
    await reader.safety.blockUser(author.uid);
    await disableNetwork(reader.db);

    await expect(reader.posts.getStepsByUser(author.uid)).rejects.toMatchObject({
      code: 'unavailable',
    });
  });

  it('lets a blocked person delete a step the blocker reacted to', async () => {
    const [author, fan] = await createUsers('author', 'fan');
    const { step, journeyId } = await createJourneyWithStep(author);
    await fan.reactions.setStepLiked(step.id, true);
    await fan.comments.addComment(step.id, 'Nice');
    await fan.safety.blockUser(author.uid);

    expect(await author.comments.getComments(step.id)).toEqual([]);
    await author.posts.deleteStep(step.id);
    expect(await author.posts.getStep(step.id)).toBeNull();
    await author.profiles.deleteJourney(journeyId);
    expect((await author.profiles.getProfile(author.uid))?.stepsCount).toBe(0);
  });

  it('hides quotes of a blocked person, also in own steps, and refuses new ones', async () => {
    const [inspirer, follower, reader] = await createUsers('inspirer', 'follower', 'reader');
    const { step: inspiringStep } = await createJourneyWithStep(inspirer);
    const { step } = await createJourneyWithStep(follower, {
      inspiredFromStepId: inspiringStep.id,
    });
    const { step: ownStep, journeyId } = await createJourneyWithStep(reader, {
      inspiredFromStepId: inspiringStep.id,
    });
    expect((await reader.posts.getStep(step.id))?.inspiredBy?.authorId).toBe(inspirer.uid);

    await inspirer.safety.blockUser(reader.uid);
    expect(await reader.posts.getStep(step.id)).toMatchObject({ id: step.id, inspiredBy: null });
    expect(await reader.posts.getRelatedSteps()).toMatchObject([
      { id: ownStep.id, inspiredBy: null },
    ]);
    const { posts } = await reader.feed.getUserFeed(follower.uid);
    expect(posts[0].inspiredBy).toBeUndefined();
    expect((await follower.posts.getStep(step.id))?.inspiredBy?.authorId).toBe(inspirer.uid);
    await expect(
      reader.posts.createStep(stepRequest(journeyId, { inspiredFromStepId: inspiringStep.id })),
    ).rejects.toThrow('no longer exists');
  });
});
