import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { deleteLearner } from '../src/deletion.mts';
import { getDeletionRef, type PartnerContext } from '../src/partnerContext.mts';
import { shareMilestone } from '../src/sharing.mts';
import { finishOldDeletions } from '../src/unfinishedDeletions.mts';
import { createBusyLearner } from './support/busyLearner.mts';
import { createLearner, createPost, createZiriritUser, getTestDb } from './support/emulator.mts';
import { breakAfterNextChange, watchTransactions } from './support/interruptions.mts';
import { readDocument, readDocumentsWith } from './support/storedDocuments.mts';

const MINUTE = 60_000;

const share = (ctx: PartnerContext) =>
  shareMilestone(ctx, { shareId: randomUUID(), content: 'Hangul!', learningLanguage: 'ko' });

/** Only the mark is stored, and everything else is still there. */
const breakOffDeletion = async (ctx: PartnerContext, minutesAgo: number): Promise<void> => {
  const db = breakAfterNextChange(ctx.db);
  await expect(deleteLearner({ ...ctx, db })).rejects.toThrow('connection lost');
  await getDeletionRef(ctx.db, ctx.learner.userId).update({
    startedAt: new Date(Date.now() - minutesAgo * MINUTE),
  });
};

describe('finishing deletions that broke off', () => {
  it('finishes all that are older than an hour', async () => {
    const [busyLearner, otherLearner] = [await createBusyLearner(), createLearner()];
    await share(otherLearner);
    await breakOffDeletion(busyLearner.ctx, 61);
    await breakOffDeletion(otherLearner, 24 * 60);

    expect(await finishOldDeletions(getTestDb())).toEqual({ finishedCount: 2, errors: [] });
    expect(await readDocumentsWith(busyLearner.peopleIds)).toEqual(busyLearner.remainingDocuments);
    expect(await readDocumentsWith([otherLearner.learner.userId])).toEqual({});
    await expect(share(otherLearner)).resolves.toMatchObject({ content: 'Hangul!' });
  });

  it('leaves the others to those who started them', async () => {
    const learner = createLearner();
    await share(learner);
    await breakOffDeletion(learner, 59);
    const documentsBefore = await readDocumentsWith([learner.learner.userId]);

    expect(await finishOldDeletions(getTestDb())).toEqual({ finishedCount: 0, errors: [] });
    expect(await readDocumentsWith([learner.learner.userId])).toEqual(documentsBefore);
  });

  it('goes on after one that fails, and never touches somebody from Ziririt', async () => {
    const learner = createLearner();
    await share(learner);
    await breakOffDeletion(learner, 61);
    const person = await createZiriritUser();
    await createPost({ userId: person.id });
    const wrongMark = getDeletionRef(getTestDb(), person.id);
    await wrongMark.set({ startedAt: new Date(0) });
    const documentsBefore = await readDocumentsWith([person.id]);

    expect(await finishOldDeletions(getTestDb())).toEqual({
      finishedCount: 1,
      errors: [new Error('Only somebody from a partner app can be deleted here')],
    });
    expect(await readDocumentsWith([learner.learner.userId])).toEqual({});
    expect(await readDocumentsWith([person.id])).toEqual(documentsBefore);
    await wrongMark.delete();
  });

  it('leaves alone what the learner shared after finishing it themselves', async () => {
    const learner = createLearner();
    await share(learner);
    await breakOffDeletion(learner, 61);
    let isFinished = false;
    const finishAndShareAgain = async (): Promise<void> => {
      if (isFinished) {
        return;
      }

      isFinished = true;
      await deleteLearner(learner);
      await share(learner);
    };

    const db = watchTransactions(getTestDb(), { before: finishAndShareAgain });
    expect(await finishOldDeletions(db)).toEqual({ finishedCount: 1, errors: [] });
    expect(isFinished).toBe(true);
    expect(await readDocument(`users/${learner.learner.userId}`)).toMatchObject({ stepsCount: 1 });
  });
});
