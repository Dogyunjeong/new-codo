import { expect, it, vi } from 'vitest';
import { MAX_BATCH_WRITES } from '../../../../packages/shared-api-controllers/src/firestore/chunks.mts';
import { withAdminAccess } from '../support/adminAccess.mts';
import { setUpEmulatorUsers } from '../support/emulatorUsers.mts';
import { createJourneyWithStep } from '../support/journeyWithStep.mts';
import { findPathsWith } from '../support/storedTraces.mts';

// The app saves 400 changes at once. So many documents would slow the emulator down
// until other tests fail, so this does not show that Firestore takes a batch of that
// size. It shows that several batches delete everything, and that the rules look up
// nothing for each single document: for one batch they may look up only 20.
vi.mock(
  '../../../../packages/shared-api-controllers/src/firestore/chunks.mts',
  async (importOriginal) => ({ ...(await importOriginal<object>()), MAX_BATCH_WRITES: 25 }),
);

const createUsers = setUpEmulatorUsers();

it('deletes an account that needs more than one batch', async () => {
  const [leaver, fan] = await createUsers('leaver', 'fan');
  const { step } = await createJourneyWithStep(leaver);
  const documentsOfEachKind = MAX_BATCH_WRITES + 5;
  await withAdminAccess(async ({ db }) => {
    const batch = db.batch();
    const posts = db.collection('posts');
    const comments = db.collection(`posts/${step.id}/comments`);
    const savedSteps = db.collection(`users/${leaver.uid}/savedSteps`);
    const quote = { authorId: leaver.uid, excerpt: 'Words of the leaver' };

    Array.from({ length: documentsOfEachKind }).forEach(() => {
      batch.create(posts.doc(), { userId: leaver.uid, isPrivate: false });
      batch.create(posts.doc(), { userId: fan.uid, isPrivate: false, inspiredBy: quote });
      batch.create(comments.doc(), { userId: fan.uid });
      batch.create(savedSteps.doc(), { stepId: 'step' });
    });
    await batch.commit();
  });

  await leaver.accountDeletion.deleteAccountData(leaver.uid);
  expect(MAX_BATCH_WRITES).toBe(25);
  expect(await findPathsWith([leaver.uid, step.id])).toEqual([
    `users/${leaver.uid}/private/account`,
  ]);
  // The fan keeps the steps that quoted the leaver, but no comment on the deleted one.
  const pathsOfFan = await findPathsWith([fan.uid]);
  expect(pathsOfFan.filter((path) => path.startsWith('posts/'))).toHaveLength(documentsOfEachKind);
});
