import { describe, expect, it } from 'vitest';
import { daysAgo } from '../support/daysAgo.mts';
import type { EmulatorUser } from '../support/emulatorUser.mts';
import { setUpEmulatorUsers } from '../support/emulatorUsers.mts';
import {
  createJourneyWithPrivateStep,
  createJourneyWithStep,
} from '../support/journeyWithStep.mts';

const createUsers = setUpEmulatorUsers();
const permissionDenied = { code: 'permission-denied' };

describe.concurrent('a step among the others', () => {
  it('shows private steps in between to the author only', async () => {
    const [author, reader] = await createUsers('author', 'reader');
    const { journeyId, firstStep, privateStep, lastStep } =
      await createJourneyWithPrivateStep(author);
    const loadStepIds = async ({ posts }: EmulatorUser) =>
      (await posts.getJourneySteps(journeyId)).map(({ id }) => id);

    expect(await loadStepIds(author)).toEqual([firstStep.id, privateStep.id, lastStep.id]);
    expect(await loadStepIds(reader)).toEqual([firstStep.id, lastStep.id]);

    expect(await author.posts.getStepWithNeighbors(lastStep.id)).toMatchObject({
      previousStep: { stepId: privateStep.id, isPrivate: true },
      nextStep: null,
    });
    expect(await reader.posts.getStepWithNeighbors(lastStep.id)).toMatchObject({
      previousStep: { stepId: firstStep.id },
      nextStep: null,
    });
    expect(await reader.posts.getStepWithNeighbors(firstStep.id)).toMatchObject({
      previousStep: null,
      nextStep: { stepId: lastStep.id },
    });
    await expect(reader.posts.getStepWithNeighbors(privateStep.id)).rejects.toMatchObject(
      permissionDenied,
    );
  });

  it('finds the own steps around a new one', async () => {
    const [author] = await createUsers('author');
    const { journeyId, firstStep, privateStep, lastStep } =
      await createJourneyWithPrivateStep(author);

    expect(await author.posts.getOwnStepsAround(journeyId)).toMatchObject({
      previousStep: { stepId: lastStep.id },
      nextStep: null,
    });
    expect(await author.posts.getOwnStepsAround(journeyId, daysAgo(3))).toMatchObject({
      previousStep: { stepId: firstStep.id },
      nextStep: { stepId: privateStep.id },
    });
  });

  it('shows what a step led to, but not across a block', async () => {
    const [author, fan, reader] = await createUsers('author', 'fan', 'reader');
    const { step, journeyId } = await createJourneyWithStep(author);
    const { step: answer } = await createJourneyWithStep(fan, { inspiredFromStepId: step.id });
    await createJourneyWithStep(fan, { inspiredFromStepId: step.id, isPrivate: true });

    expect(await reader.posts.getStepWithNeighbors(step.id)).toMatchObject({
      outcome: {
        people: [{ userId: fan.uid }],
        peopleCount: 1,
        latestStep: { stepId: answer.id },
      },
    });
    expect((await reader.posts.getStepsInspiredBy(step.id)).map(({ id }) => id)).toEqual([
      answer.id,
    ]);

    await fan.safety.blockUser(reader.uid);
    expect(await reader.posts.getStepWithNeighbors(step.id)).toMatchObject({
      outcome: { people: [], peopleCount: 0, latestStep: null },
    });
    expect(await reader.posts.getStepsInspiredBy(step.id)).toEqual([]);
  });
});
