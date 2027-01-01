import type { StepStoryPage } from '@base/shared-types';
import { describe, expect, it } from 'vitest';
import { setUpEmulatorUsers } from '../support/emulatorUsers.mts';
import { findStepInFeed, toStoryPageLoader, type LoadFeedPage } from '../support/feedPages.mts';
import {
  createJourneyWithPrivateStep,
  createJourneyWithStep,
  stepRequest,
} from '../support/journeyWithStep.mts';

const createUsers = setUpEmulatorUsers();

const loadAllPages = async (
  loadPage: (cursor?: string) => Promise<StepStoryPage>,
  cursor?: string,
): Promise<StepStoryPage[]> => {
  const page = await loadPage(cursor);

  if (!page.nextCursor) {
    return [page];
  }

  return [page, ...(await loadAllPages(loadPage, page.nextCursor))];
};

describe.concurrent('feeds and search', () => {
  it('pages through the steps of followed people without gaps or repeats', async () => {
    const [author, follower, stranger] = await createUsers('author', 'follower', 'stranger');
    const { journeyId } = await createJourneyWithStep(author);
    await createJourneyWithStep(stranger);
    await Promise.all(
      Array.from({ length: 4 }, () =>
        Array.from({ length: 6 }).reduce<Promise<unknown>>(
          (previousJourney) => previousJourney.then(() => createJourneyWithStep(author)),
          Promise.resolve(),
        ),
      ),
    );

    expect(await follower.feed.getFollowingStories()).toEqual({
      stories: [],
      nextCursor: null,
    });
    await follower.profiles.followUser(author.uid);
    const pages = await loadAllPages(follower.feed.getFollowingStories);
    const steps = pages.flatMap((page) => page.stories);

    expect(pages.map((page) => page.stories.length)).toEqual([20, 5]);
    expect(new Set(steps.map(({ id }) => id)).size).toBe(25);
    expect(steps.every((step) => step.author.userId === author.uid)).toBe(true);
    expect(steps[24].journey?.journeyId).toBe(journeyId);
    const times = steps.map(({ createdAt }) => createdAt.getTime());
    expect(times).toEqual([...times].sort((timeA, timeB) => timeB - timeA));
  });

  it('shows a new public step for everyone and in its own category only', async () => {
    const [author, reader] = await createUsers('author', 'reader');
    const { step } = await createJourneyWithStep(author);
    const isShownIn = async <Step extends { id: string }>(loadPage: LoadFeedPage<Step>) =>
      Boolean(await findStepInFeed(loadPage, step.id));

    expect(await isShownIn(toStoryPageLoader(reader.feed.getForYouStories))).toBe(true);
    expect(await isShownIn((cursor) => reader.feed.getCategoryFeed('health', cursor))).toBe(true);
    expect(await isShownIn((cursor) => reader.feed.getCategoryFeed('career', cursor))).toBe(false);
  });

  it('shows one story per journey on Home, with the public steps before it', async () => {
    const [author, follower] = await createUsers('author', 'follower');
    const { journeyId, firstStep, lastStep } = await createJourneyWithPrivateStep(author);
    await follower.profiles.followUser(author.uid);

    // The step about the past was shared last, so it is the newest one in a feed.
    const { stories, nextCursor } = await follower.feed.getFollowingStories();
    expect(stories).toMatchObject([{ id: firstStep.id, journeySteps: [] }]);
    expect(nextCursor).toBeNull();

    const newStep = await author.posts.createStep(stepRequest(journeyId));
    const newStory = {
      id: newStep.id,
      journeySteps: [{ stepId: firstStep.id }, { stepId: lastStep.id }],
    };
    const loadHealthStories = (cursor?: string) =>
      follower.feed.getCategoryStories('health', cursor);
    const findNewStory = (loadStories: (cursor?: string) => Promise<StepStoryPage>) =>
      findStepInFeed(toStoryPageLoader(loadStories), newStep.id);

    expect((await follower.feed.getFollowingStories()).stories).toMatchObject([newStory]);
    expect(await findNewStory(follower.feed.getForYouStories)).toMatchObject(newStory);
    expect(await findNewStory(loadHealthStories)).toMatchObject(newStory);
    // The author does not get the private step in between either.
    expect(await findNewStory(author.feed.getForYouStories)).toMatchObject(newStory);
  });

  it('shows public journeys and the most liked steps first in explore', async () => {
    const [author, reader] = await createUsers('author', 'reader');
    await createJourneyWithStep(author);
    const { popularSteps, journeys } = await reader.feed.getExplore();
    const likesCounts = popularSteps.map(({ likesCount }) => likesCount);

    expect(popularSteps.length).toBeGreaterThan(0);
    expect(likesCounts).toEqual([...likesCounts].sort((countA, countB) => countB - countA));
    expect(journeys.length).toBeGreaterThan(0);
    expect(journeys.every(({ isPrivate }) => !isPrivate)).toBe(true);
  });

  it('finds people, journeys and steps whatever the case', async () => {
    const [author, reader] = await createUsers('Author', 'reader');
    const tag = `tag${author.uid}`;
    const { journeyId, step } = await createJourneyWithStep(author, { hashtags: [tag] });
    await author.profiles.updateOwnProfile({
      displayName: `Zoë ${author.uid}`,
      bio: 'Runner',
      interests: ['health'],
    });

    const authorProfile = await author.profiles.getProfile(author.uid);
    const [byName, byUsername, byTitle, byHashtag, byNothing] = await Promise.all([
      reader.feed.search(`ZOË ${author.uid.slice(0, 12)}`),
      reader.feed.search(authorProfile?.username ?? ''),
      reader.feed.search(`morning RUNS ${author.uid.slice(0, 12)}`),
      reader.feed.search(`#${tag.toUpperCase()}`),
      reader.feed.search('  '),
    ]);

    expect(byName.users).toMatchObject([{ userId: author.uid, bio: 'Runner' }]);
    expect(byUsername.users).toMatchObject([{ userId: author.uid }]);
    expect(byTitle.journeys).toMatchObject([{ id: journeyId }]);
    expect(byHashtag.steps).toMatchObject([{ id: step.id }]);
    expect(byNothing).toEqual({ users: [], journeys: [], steps: [] });
  });
});
