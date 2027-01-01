import { doc, getDoc, runTransaction, updateDoc } from 'firebase/firestore';
import { describe, expect, it } from 'vitest';
import type { StepDetails } from '@base/shared-types';
import type { EmulatorUser } from '../support/emulatorUser.mts';
import { setUpEmulatorUsers } from '../support/emulatorUsers.mts';
import { createJourneyWithStep, stepRequest } from '../support/journeyWithStep.mts';
import { toPhotos, toPhotoUrl } from '../support/photos.mts';
import { readStoredUser } from '../support/storedUser.mts';

const createUsers = setUpEmulatorUsers();
const permissionDenied = { code: 'permission-denied' };

const toIds = (steps: StepDetails[]): string[] => steps.map(({ id }) => id);

const readStoredPost = async ({ db }: EmulatorUser, stepId: string) =>
  (await getDoc(doc(db, 'posts', stepId))).data();

interface OwnJourney {
  owner: EmulatorUser;
  journeyId: string;
}

/** Everything about a journey and its owner that anybody can read without the steps. */
const readPublicTotals = async (reader: EmulatorUser, { owner, journeyId }: OwnJourney) => {
  const [journey, user] = await Promise.all([
    getDoc(doc(reader.db, 'journeys', journeyId)),
    getDoc(doc(reader.db, 'users', owner.uid)),
  ]);
  return { journey: journey.data(), user: user.data() };
};

const loadCounts = async (viewer: EmulatorUser, { owner, journeyId }: OwnJourney) => {
  const [journey, profile] = await Promise.all([
    viewer.profiles.getJourneySummary(journeyId),
    viewer.profiles.getProfile(owner.uid),
  ]);
  return { inJourney: journey?.stepsCount, ofUser: profile?.stepsCount };
};

describe.concurrent('a private step', () => {
  it('is there for its author only, who also has it counted', async () => {
    const [owner, reader] = await createUsers('owner', 'reader');
    const { journeyId, step: openStep } = await createJourneyWithStep(owner);
    const publicTotals = await readPublicTotals(reader, { owner, journeyId });
    const privateStep = await owner.posts.createStep(
      stepRequest(journeyId, { isPrivate: true, mediaFiles: toPhotos('private') }),
    );

    expect(privateStep).toMatchObject({
      isPrivate: true,
      journey: { stepsCount: 2 },
    });
    expect(privateStep).toEqual(await owner.posts.getStep(privateStep.id));
    expect(await reader.posts.getStep(openStep.id)).toMatchObject({
      journey: { stepsCount: 1 },
    });
    expect(await readPublicTotals(reader, { owner, journeyId })).toEqual(publicTotals);

    expect(await loadCounts(owner, { owner, journeyId })).toEqual({ inJourney: 2, ofUser: 2 });
    expect(await loadCounts(reader, { owner, journeyId })).toEqual({ inJourney: 1, ofUser: 1 });
    expect(await owner.profiles.getJourneySummaries(owner.uid)).toMatchObject([
      { stepsCount: 2, lastStepAt: privateStep.happenedAt },
    ]);
    expect(await reader.profiles.getJourneySummaries(owner.uid)).toMatchObject([
      { stepsCount: 1, lastStepAt: openStep.happenedAt },
    ]);

    expect(toIds(await owner.posts.getJourneySteps(journeyId))).toEqual([
      openStep.id,
      privateStep.id,
    ]);
    expect(toIds(await owner.posts.getStepsByUser(owner.uid))).toEqual([
      privateStep.id,
      openStep.id,
    ]);
    expect(toIds(await reader.posts.getJourneySteps(journeyId))).toEqual([openStep.id]);
    expect(toIds(await reader.posts.getStepsByUser(owner.uid))).toEqual([openStep.id]);
    await Promise.all([
      expect(reader.posts.getStep(privateStep.id)).rejects.toMatchObject(permissionDenied),
      expect(reader.comments.getComments(privateStep.id)).rejects.toMatchObject(permissionDenied),
      expect(reader.reactions.setStepLiked(privateStep.id, true)).rejects.toMatchObject(
        permissionDenied,
      ),
    ]);
  });

  it('can be opened and made private again, and the journey follows', async () => {
    const [owner, reader] = await createUsers('owner', 'reader');
    const { journeyId } = await createJourneyWithStep(owner, { mediaFiles: toPhotos('first') });
    const step = await owner.posts.createStep(
      stepRequest(journeyId, { isPrivate: true, mediaFiles: toPhotos('second') }),
    );

    await owner.posts.setStepPrivate(step.id, false);
    expect(await reader.posts.getStep(step.id)).toMatchObject({ isPrivate: false });
    expect(await loadCounts(reader, { owner, journeyId })).toEqual({ inJourney: 2, ofUser: 2 });
    expect(await reader.profiles.getJourneySummary(journeyId)).toMatchObject({
      lastStepAt: step.happenedAt,
      coverImageUrl: toPhotoUrl('second'),
    });

    await owner.posts.setStepPrivate(step.id, true);
    await expect(reader.posts.getStep(step.id)).rejects.toMatchObject(permissionDenied);
    expect(await loadCounts(reader, { owner, journeyId })).toEqual({ inJourney: 1, ofUser: 1 });
    expect(await loadCounts(owner, { owner, journeyId })).toEqual({ inJourney: 2, ofUser: 2 });
    expect((await reader.profiles.getJourneySummary(journeyId))?.coverImageUrl).toBe(
      toPhotoUrl('first'),
    );
  });

  it('stays private when a try to open it arrives after its author took that back', async () => {
    const [owner, reader] = await createUsers('owner', 'reader');
    const { journeyId } = await createJourneyWithStep(owner);
    const { id } = await owner.posts.createStep(stepRequest(journeyId, { isPrivate: true }));
    const postRef = doc(owner.db, 'posts', id);

    const lateSharing = runTransaction(
      owner.db,
      async (transaction) => {
        await transaction.get(postRef);
        await owner.posts.setStepPrivate(id, true);
        transaction.update(postRef, { isPrivate: false, isStepPrivate: false });
      },
      { maxAttempts: 1 },
    );

    await expect(lateSharing).rejects.toThrow();
    expect(await readStoredPost(owner, id)).toMatchObject({ isPrivate: true, isStepPrivate: true });
    await expect(reader.posts.getStep(id)).rejects.toMatchObject(permissionDenied);
  });

  it('is only made private again by the undo of the try that opened it', async () => {
    const [owner, reader] = await createUsers('owner', 'reader');
    const { journeyId } = await createJourneyWithStep(owner);
    const { id } = await owner.posts.createStep(stepRequest(journeyId, { isPrivate: true }));
    const [firstTry, secondTry] = [owner.posts.createSharingId(), owner.posts.createSharingId()];
    await owner.posts.setStepPrivate(id, false, firstTry);
    await owner.posts.setStepPrivate(id, true);
    await owner.posts.setStepPrivate(id, false, secondTry);

    await owner.posts.undoStepSharing(id, firstTry);
    expect(await reader.posts.getStep(id)).toMatchObject({ isPrivate: false });

    await owner.posts.undoStepSharing(id, secondTry);
    await expect(reader.posts.getStep(id)).rejects.toMatchObject(permissionDenied);
    expect(await loadCounts(reader, { owner, journeyId })).toEqual({ inJourney: 1, ofUser: 1 });
  });

  it('stays private when a try to open it arrives after its undo', async () => {
    const owner = (await createUsers('owner'))[0];
    const { journeyId } = await createJourneyWithStep(owner);
    const { id } = await owner.posts.createStep(stepRequest(journeyId, { isPrivate: true }));
    const postRef = doc(owner.db, 'posts', id);

    const lateSharing = runTransaction(
      owner.db,
      async (transaction) => {
        await transaction.get(postRef);
        await owner.posts.undoStepSharing(id, 'late');
        transaction.update(postRef, { isPrivate: false, isStepPrivate: false, sharingId: 'late' });
      },
      { maxAttempts: 1 },
    );

    await expect(lateSharing).rejects.toThrow();
    expect(await readStoredPost(owner, id)).toMatchObject({ isPrivate: true });
  });

  it('stays private when its public journey is saved with another name', async () => {
    const [owner, reader] = await createUsers('owner', 'reader');
    const { journeyId, step: openStep } = await createJourneyWithStep(owner);
    const privateStep = await owner.posts.createStep(stepRequest(journeyId, { isPrivate: true }));
    const title = 'Evening runs';

    await owner.profiles.updateJourney(journeyId, { title });
    // After a lost connection, the app also sends what may not have changed.
    await owner.profiles.updateJourney(journeyId, { title, isPrivate: false });

    expect(await readStoredPost(owner, privateStep.id)).toMatchObject({
      journeyTitle: title,
      isPrivate: true,
      isStepPrivate: true,
    });
    expect(await readStoredPost(reader, openStep.id)).toMatchObject({
      journeyTitle: title,
      isPrivate: false,
    });
    await expect(reader.posts.getStep(privateStep.id)).rejects.toMatchObject(permissionDenied);
    expect(await loadCounts(reader, { owner, journeyId })).toEqual({ inJourney: 1, ofUser: 1 });
  });

  it('cannot be opened or hidden by somebody else', async () => {
    const [owner, reader] = await createUsers('owner', 'reader');
    const { journeyId, step } = await createJourneyWithStep(owner);
    const privateStep = await owner.posts.createStep(stepRequest(journeyId, { isPrivate: true }));

    await expect(reader.posts.setStepPrivate(step.id, true)).rejects.toThrow('own steps');
    await expect(reader.posts.setStepPrivate(privateStep.id, false)).rejects.toMatchObject(
      permissionDenied,
    );
  });

  it('is deleted without a change that others could see', async () => {
    const [owner, reader] = await createUsers('owner', 'reader');
    const { journeyId } = await createJourneyWithStep(owner);
    const publicTotals = await readPublicTotals(reader, { owner, journeyId });
    const [privateStep] = await Promise.all([
      owner.posts.createStep(stepRequest(journeyId, { isPrivate: true })),
      owner.posts.createStep(stepRequest(journeyId, { isPrivate: true })),
    ]);

    await owner.posts.deleteStep(privateStep.id);
    expect(await readPublicTotals(reader, { owner, journeyId })).toEqual(publicTotals);
    expect(await loadCounts(owner, { owner, journeyId })).toEqual({ inJourney: 2, ofUser: 2 });

    await owner.profiles.deleteJourney(journeyId);
    expect(await owner.posts.getStepsByUser(owner.uid)).toEqual([]);
    expect(await readStoredUser(owner)).toMatchObject({
      stepsCount: 0,
      journeysCount: 0,
    });
  });
});

describe.concurrent('the words of a step', () => {
  it('leave public steps when it becomes private, and are hidden in all others', async () => {
    const [author, friend] = await createUsers('author', 'friend');
    const { step } = await createJourneyWithStep(author, { content: 'For everyone' });
    const quoting = { inspiredFromStepId: step.id };
    const { step: publicAnswer } = await createJourneyWithStep(friend, quoting);
    const { step: privateAnswer } = await createJourneyWithStep(friend, {
      ...quoting,
      isPrivate: true,
    });
    const loadQuotes = async () => {
      const answers = await Promise.all(
        [publicAnswer, privateAnswer].map(({ id }) => friend.posts.getStep(id)),
      );
      return answers.map((answer) => answer?.inspiredBy?.excerpt);
    };
    expect(await loadQuotes()).toEqual(['For everyone', 'For everyone']);

    await author.posts.setStepPrivate(step.id, true);
    expect(await loadQuotes()).toEqual([undefined, undefined]);
    expect(await readStoredPost(friend, publicAnswer.id)).not.toHaveProperty('inspiredBy');

    // The author cannot reach the copy in the private step, so it comes back.
    await author.posts.setStepPrivate(step.id, false);
    expect(await loadQuotes()).toEqual([undefined, 'For everyone']);
  });

  it('leave public steps when its journey becomes private', async () => {
    const [author, friend] = await createUsers('author', 'friend');
    const { step, journeyId } = await createJourneyWithStep(author);
    const { step: answer } = await createJourneyWithStep(friend, { inspiredFromStepId: step.id });

    await author.profiles.updateJourney(journeyId, { isPrivate: true });
    expect(await readStoredPost(friend, answer.id)).not.toHaveProperty('inspiredBy');
    expect(await readStoredPost(friend, answer.id)).toHaveProperty('inspiredFromPostId', step.id);
  });

  it('do not come back once it was hidden and deleted, whatever opens around them', async () => {
    const [author, friend, reader] = await createUsers('author', 'friend', 'reader');
    const { step } = await createJourneyWithStep(author, { content: 'Too personal' });
    const quoting = { inspiredFromStepId: step.id };
    const { journeyId } = await createJourneyWithStep(friend);
    const privateAnswer = await friend.posts.createStep(
      stepRequest(journeyId, { ...quoting, isPrivate: true }),
    );
    const { step: answerInPrivateJourney, journeyId: privateJourneyId } =
      await createJourneyWithStep(friend, { ...quoting, isPrivate: true });
    const answerIds = [privateAnswer.id, answerInPrivateJourney.id];
    const readAnswers = (user: EmulatorUser) =>
      Promise.all(answerIds.map((answerId) => readStoredPost(user, answerId)));
    expect(JSON.stringify(await readAnswers(friend))).toContain('Too personal');

    await author.posts.setStepPrivate(step.id, true);
    await author.posts.deleteStep(step.id);
    expect(await friend.posts.getStep(privateAnswer.id)).toMatchObject({ inspiredBy: null });

    await friend.posts.setStepPrivate(privateAnswer.id, false);
    await friend.profiles.updateJourney(privateJourneyId, { isPrivate: false });
    const publicAnswers = await readAnswers(reader);
    expect(publicAnswers).toMatchObject(
      answerIds.map((id) => ({ id, isPrivate: false, inspiredFromPostId: step.id })),
    );
    expect(JSON.stringify(publicAnswers)).not.toContain('Too personal');
  });

  it.each([
    ['by itself', ({ posts }: EmulatorUser, stepId: string) => posts.deleteStep(stepId)],
    [
      'with its journey',
      ({ profiles }: EmulatorUser, _stepId: string, journeyId: string) =>
        profiles.deleteJourney(journeyId),
    ],
  ])('leave public steps at the latest when it is deleted %s', async (_name, deleteStep) => {
    const [author, friend] = await createUsers('author', 'friend');
    const { step, journeyId } = await createJourneyWithStep(author);
    const { step: answer } = await createJourneyWithStep(friend, { inspiredFromStepId: step.id });

    // As when the connection got lost after the step was hidden, and before its words were.
    await updateDoc(doc(author.db, 'posts', step.id), { isPrivate: true, isStepPrivate: true });
    expect(await readStoredPost(friend, answer.id)).toHaveProperty('inspiredBy');

    await deleteStep(author, step.id, journeyId);
    expect(await readStoredPost(friend, answer.id)).not.toHaveProperty('inspiredBy');
  });

  it('do not become public with the steps around it when a journey opens', async () => {
    const [owner, reader] = await createUsers('owner', 'reader');
    const { step, journeyId } = await createJourneyWithStep(owner, { isPrivate: true });
    const quote = async (stepId: string): Promise<StepDetails> =>
      owner.posts.createStep(stepRequest(journeyId, { inspiredFromStepId: stepId }));
    const privateStep = await owner.posts.createStep(stepRequest(journeyId, { isPrivate: true }));
    const quoteOfPrivateStep = await quote(privateStep.id);
    const quoteOfOpeningStep = await quote(step.id);
    expect(quoteOfPrivateStep.inspiredBy).not.toBeNull();

    await owner.profiles.updateJourney(journeyId, { isPrivate: false });
    expect(toIds(await reader.posts.getJourneySteps(journeyId))).toEqual([
      step.id,
      quoteOfPrivateStep.id,
      quoteOfOpeningStep.id,
    ]);
    expect(await readStoredPost(reader, quoteOfPrivateStep.id)).not.toHaveProperty('inspiredBy');
    expect(await readStoredPost(reader, quoteOfOpeningStep.id)).toHaveProperty('inspiredBy');
    expect(await loadCounts(reader, { owner, journeyId })).toEqual({ inJourney: 3, ofUser: 3 });
  });

  it('do not become public with a single step that quotes them', async () => {
    const [owner, reader] = await createUsers('owner', 'reader');
    const { journeyId } = await createJourneyWithStep(owner);
    const privateStep = await owner.posts.createStep(stepRequest(journeyId, { isPrivate: true }));
    const answer = await owner.posts.createStep(
      stepRequest(journeyId, { isPrivate: true, inspiredFromStepId: privateStep.id }),
    );

    await owner.posts.setStepPrivate(answer.id, false);
    expect(await readStoredPost(reader, answer.id)).not.toHaveProperty('inspiredBy');
  });
});
