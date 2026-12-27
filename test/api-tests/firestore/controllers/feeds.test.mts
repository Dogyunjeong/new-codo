import { describe, expect, it } from 'vitest';
import type { StepPage } from '@base/shared-types';
import { setUpEmulatorUsers } from '../support/emulatorUsers.mts';
import { createJourneyWithStep, stepRequest } from '../support/journeyWithStep.mts';

const createUsers = setUpEmulatorUsers();

const loadAllPages = async (
  loadPage: (cursor?: string) => Promise<StepPage>,
  cursor?: string,
): Promise<StepPage[]> => {
  const page = await loadPage(cursor);

  if (!page.nextCursor) {
    return [page];
  }

  return [page, ...(await loadAllPages(loadPage, page.nextCursor))];
};

/** Other tests add steps at the same time, so a new step may have left the first page. */
const isStepWithinPages = async (
  stepId: string,
  loadPage: (cursor?: string) => Promise<StepPage>,
  pagesLeft: number,
  cursor?: string,
): Promise<boolean> => {
  const page = await loadPage(cursor);

  if (page.steps.some(({ id }) => id === stepId)) {
    return true;
  }

  if (!page.nextCursor || pagesLeft === 1) {
    return false;
  }

  return isStepWithinPages(stepId, loadPage, pagesLeft - 1, page.nextCursor);
};

describe.concurrent('feeds and search', () => {
  it('pages through the following feed without gaps or repeats', async () => {
    const [author, follower, stranger] = await createUsers('author', 'follower', 'stranger');
    const { journeyId } = await createJourneyWithStep(author);
    await createJourneyWithStep(stranger);
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        const { journey } = await author.profiles.createJourney({ title: 'Side journey' });
        await Array.from({ length: 6 }).reduce<Promise<unknown>>(
          (previousStep) =>
            previousStep.then(() => author.posts.createStep(stepRequest(journey.id))),
          Promise.resolve(),
        );
      }),
    );

    expect(await follower.feed.getFollowingFeed()).toEqual({ steps: [], nextCursor: null });
    await follower.profiles.followUser(author.uid);
    const pages = await loadAllPages(follower.feed.getFollowingFeed);
    const steps = pages.flatMap((page) => page.steps);

    expect(pages.map((page) => page.steps.length)).toEqual([20, 5]);
    expect(new Set(steps.map(({ id }) => id)).size).toBe(25);
    expect(steps.every((step) => step.author.userId === author.uid)).toBe(true);
    expect(steps[24].journey?.journeyId).toBe(journeyId);
    const times = steps.map(({ createdAt }) => createdAt.getTime());
    expect(times).toEqual([...times].sort((timeA, timeB) => timeB - timeA));
  });

  it('shows a new public step in the for-you feed and in its own category only', async () => {
    const [author, reader] = await createUsers('author', 'reader');
    const { step } = await createJourneyWithStep(author);
    const isShownIn = async (loadPage: (cursor?: string) => Promise<StepPage>) =>
      isStepWithinPages(step.id, loadPage, 5);

    expect(await isShownIn(reader.feed.getForYouFeed)).toBe(true);
    expect(await isShownIn((cursor) => reader.feed.getCategoryFeed('health', cursor))).toBe(true);
    expect(await isShownIn((cursor) => reader.feed.getCategoryFeed('career', cursor))).toBe(false);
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
