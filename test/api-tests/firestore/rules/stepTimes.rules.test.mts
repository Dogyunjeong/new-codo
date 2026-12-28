import { deleteField, doc, updateDoc, type DocumentData } from 'firebase/firestore';
import { describe, it } from 'vitest';
import { patchAsAdmin } from '../support/adminAccess.mts';
import type { SignedInFirebase } from '../support/signedInFirebase.mts';
import {
  createPost,
  expectAllowed,
  expectRefused,
  signInMember,
  type StoredDocument,
} from './rulesFixtures.mts';

const HOUR_IN_MS = 60 * 60 * 1000;

const hoursFromNow = (hours: number): Date => new Date(Date.now() + hours * HOUR_IN_MS);

const invalidTimes = [null, 'today', 1735689600000, hoursFromNow(25)];

const updateAs = (
  member: SignedInFirebase,
  post: StoredDocument,
  changes: DocumentData,
): Promise<void> => updateDoc(doc(member.db, 'posts', post.id), changes);

// `happenedAt` sorts a journey, `createdAt` the feeds of everyone.
describe.concurrent.each(['happenedAt', 'createdAt'])('%s of a step', (field) => {
  it('can be in the past, and slightly ahead for a wrong clock', async () => {
    const author = await signInMember('author');

    await expectAllowed(createPost(author, { [field]: new Date('1999-05-01T12:00:00Z') }));
    await expectAllowed(createPost(author, { [field]: hoursFromNow(23) }));
  });

  it('must be there on a new step, and not in the future', async () => {
    const author = await signInMember('author');

    await Promise.all(
      [undefined, ...invalidTimes].map((time) =>
        expectRefused(createPost(author, { [field]: time })),
      ),
    );
  });

  it('can be changed, but not to an invalid one', async () => {
    const author = await signInMember('author');
    const step = await createPost(author);

    await expectAllowed(updateAs(author, step, { [field]: new Date('2020-02-02T12:00:00Z') }));
    await Promise.all(
      [...invalidTimes, deleteField()].map((time) =>
        expectRefused(updateAs(author, step, { [field]: time })),
      ),
    );
  });

  it('does not stop other edits of an old step that lacks it', async () => {
    const author = await signInMember('author');
    const step = await createPost(author);
    await patchAsAdmin(`posts/${step.id}`, { [field]: null });

    await expectAllowed(updateAs(author, step, { content: 'Edited' }));
  });
});
