import { doc, updateDoc } from 'firebase/firestore';
import { describe, expect, it } from 'vitest';
import { setUpEmulatorUsers } from '../support/emulatorUsers.mts';
import {
  createJourneyWithPrivateStep,
  createJourneyWithStep,
} from '../support/journeyWithStep.mts';

const createUsers = setUpEmulatorUsers();

describe.concurrent('my journeys', () => {
  it('come with private steps, the last step and the latest answer', async () => {
    const [author, fan] = await createUsers('author', 'fan');
    const { journeyId, firstStep, privateStep, lastStep } =
      await createJourneyWithPrivateStep(author);
    const { journey: emptyJourney } = await author.profiles.createJourney({ title: 'Empty' });
    const { step: answer } = await createJourneyWithStep(fan, { inspiredFromStepId: firstStep.id });

    const journeys = await author.profiles.getOwnJourneys();
    expect(journeys.map(({ id }) => id)).toEqual([journeyId, emptyJourney.id]);
    expect(journeys[0]).toMatchObject({
      stepsCount: 3,
      lastStep: { id: lastStep.id },
      latestAnswer: { ownStep: { stepId: firstStep.id }, answer: { stepId: answer.id } },
    });
    expect(journeys[1]).toMatchObject({ lastStep: null, latestAnswer: null });
  });

  it('are shown although an answered step is gone, or somebody made one up', async () => {
    const [author, fan] = await createUsers('author', 'fan');
    const { journeyId, firstStep, lastStep } = await createJourneyWithPrivateStep(author);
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
