import { doc, updateDoc } from 'firebase/firestore';
import { describe, expect, it } from 'vitest';
import type { StepStory, StepStoryPage } from '@base/shared-types';
import type { EmulatorUser } from '../support/emulatorUser.mts';
import { setUpEmulatorUsers } from '../support/emulatorUsers.mts';
import { createJourneyWithStep, stepRequest } from '../support/journeyWithStep.mts';

const createUsers = setUpEmulatorUsers();
const permissionDenied = { code: 'permission-denied' };
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

const daysAgo = (days: number): Date => new Date(Date.now() - days * MILLISECONDS_PER_DAY);

/** Three steps in one public journey: a past one, a private one, and one of today. */
const createLine = async (author: EmulatorUser) => {
  const { journeyId, step: lastStep } = await createJourneyWithStep(author);
  const privateStep = await author.posts.createStep(
    stepRequest(journeyId, { isPrivate: true, happenedAt: daysAgo(2) }),
  );
  const firstStep = await author.posts.createStep(
    stepRequest(journeyId, { happenedAt: daysAgo(5) }),
  );

  return { journeyId, firstStep, privateStep, lastStep };
};

/** Other tests add steps at the same time, so a new step may have left the first page. */
const findStory = async (
  loadPage: (cursor?: string) => Promise<StepStoryPage>,
  stepId: string,
  pagesLeft = 5,
  cursor?: string,
): Promise<StepStory | undefined> => {
  const { stories, nextCursor } = await loadPage(cursor);
  const story = stories.find(({ id }) => id === stepId);

  if (story || !nextCursor || pagesLeft === 1) {
    return story;
  }

  return findStory(loadPage, stepId, pagesLeft - 1, nextCursor);
};

describe.concurrent('the open line', () => {
  it('shows private steps in between to the author only', async () => {
    const [author, reader] = await createUsers('author', 'reader');
    const { journeyId, firstStep, privateStep, lastStep } = await createLine(author);
    const loadLineIds = async ({ posts }: EmulatorUser) =>
      (await posts.getJourneyLine(journeyId)).map(({ id }) => id);

    expect(await loadLineIds(author)).toEqual([firstStep.id, privateStep.id, lastStep.id]);
    expect(await loadLineIds(reader)).toEqual([firstStep.id, lastStep.id]);

    expect(await author.posts.getStepOnLine(lastStep.id)).toMatchObject({
      previousStep: { stepId: privateStep.id, isPrivate: true },
      nextStep: null,
    });
    expect(await reader.posts.getStepOnLine(lastStep.id)).toMatchObject({
      previousStep: { stepId: firstStep.id },
      nextStep: null,
    });
    expect(await reader.posts.getStepOnLine(firstStep.id)).toMatchObject({
      previousStep: null,
      nextStep: { stepId: lastStep.id },
    });
    await expect(reader.posts.getStepOnLine(privateStep.id)).rejects.toMatchObject(
      permissionDenied,
    );
  });

  it('finds the own steps around a new one', async () => {
    const [author] = await createUsers('author');
    const { journeyId, firstStep, privateStep, lastStep } = await createLine(author);

    expect(await author.posts.getOwnStepsAround(journeyId)).toMatchObject({
      previousStep: { stepId: lastStep.id },
      nextStep: null,
    });
    expect(await author.posts.getOwnStepsAround(journeyId, daysAgo(3))).toMatchObject({
      previousStep: { stepId: firstStep.id },
      nextStep: { stepId: privateStep.id },
    });
  });

  it('shows what a step led to and who likes it, but not across a block', async () => {
    const [author, fan, reader] = await createUsers('author', 'fan', 'reader');
    const { step, journeyId } = await createJourneyWithStep(author);
    const { step: answer } = await createJourneyWithStep(fan, { inspiredFromStepId: step.id });
    await createJourneyWithStep(fan, { inspiredFromStepId: step.id, isPrivate: true });
    await fan.reactions.setStepLiked(step.id, true);

    expect(await reader.posts.getStepOnLine(step.id)).toMatchObject({
      outcome: {
        people: [{ userId: fan.uid }],
        peopleCount: 1,
        latestStep: { stepId: answer.id },
      },
      likedBy: [{ userId: fan.uid }],
    });
    expect((await author.posts.getJourneyLine(journeyId))[0].likedBy).toMatchObject([
      { userId: fan.uid },
    ]);
    expect((await reader.posts.getStepsInspiredBy(step.id)).map(({ id }) => id)).toEqual([
      answer.id,
    ]);

    await fan.safety.blockUser(reader.uid);
    expect(await reader.posts.getStepOnLine(step.id)).toMatchObject({
      outcome: { people: [], peopleCount: 0, latestStep: null },
      likedBy: [],
    });
    expect(await reader.posts.getStepsInspiredBy(step.id)).toEqual([]);
  });

  it('shows one story per journey on Home, with the public steps before it', async () => {
    const [author, follower] = await createUsers('author', 'follower');
    const { journeyId, firstStep, lastStep } = await createLine(author);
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
    expect((await follower.feed.getFollowingStories()).stories).toMatchObject([newStory]);
    expect(await findStory(follower.feed.getForYouStories, newStep.id)).toMatchObject(newStory);
    expect(await findStory(loadHealthStories, newStep.id)).toMatchObject(newStory);
    // The author does not get the private step in between either.
    expect(await findStory(author.feed.getForYouStories, newStep.id)).toMatchObject(newStory);
  });

  it('shows my journeys with private steps, the last step and the latest answer', async () => {
    const [author, fan] = await createUsers('author', 'fan');
    const { journeyId, firstStep, privateStep, lastStep } = await createLine(author);
    const { journey: emptyJourney } = await author.profiles.createJourney({ title: 'Empty' });
    const { step: answer } = await createJourneyWithStep(fan, { inspiredFromStepId: firstStep.id });

    const journeys = await author.profiles.getOwnJourneys();
    expect(journeys.map(({ id }) => id)).toEqual([journeyId, emptyJourney.id]);
    expect(journeys[0]).toMatchObject({
      stepsCount: 3,
      latestSteps: [firstStep, privateStep, lastStep].map(({ id }) => ({ stepId: id })),
      lastStep: { id: lastStep.id },
      latestAnswer: { ownStep: { stepId: firstStep.id }, answer: { stepId: answer.id } },
    });
    expect(journeys[1]).toMatchObject({ latestSteps: [], lastStep: null, latestAnswer: null });
  });

  it('shows my journeys although an answered step is gone, or somebody made one up', async () => {
    const [author, fan] = await createUsers('author', 'fan');
    const { journeyId, firstStep, lastStep } = await createLine(author);
    const { step: answer } = await createJourneyWithStep(fan, { inspiredFromStepId: lastStep.id });
    await createJourneyWithStep(fan, { inspiredFromStepId: firstStep.id });
    const { step: forgedAnswer } = await createJourneyWithStep(fan);
    await updateDoc(doc(fan.db, 'posts', forgedAnswer.id), {
      inspiredFromPostId: 'made-up',
      inspiredBy: { stepId: 'made-up', authorId: author.uid, authorUsername: 'a', excerpt: 'b' },
    });
    await author.posts.deleteStep(firstStep.id);

    expect(await author.profiles.getOwnJourneys()).toMatchObject([
      { id: journeyId, latestAnswer: { answer: { stepId: answer.id } } },
    ]);
  });
});
