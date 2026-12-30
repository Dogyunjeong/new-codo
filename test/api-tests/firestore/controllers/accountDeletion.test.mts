import { FirebaseError } from 'firebase/app';
import { doc, getDoc } from 'firebase/firestore';
import { describe, expect, it } from 'vitest';
import { AccountDeletionUnfinishedError } from '@base/shared-api-controllers/firestore';
import { AccountChangedError } from '../../../../packages/shared-api-controllers/src/firestore/accountDeletionErrors.mts';
import {
  createAccountWithEverything,
  expectOthersLoseNothing,
  getPathsThatStay,
  getPrivateAccountPath,
  readDocumentsOfOthers,
} from '../support/accountWithEverything.mts';
import { deleteAsAdmin, patchAsAdmin } from '../support/adminAccess.mts';
import type { EmulatorUser } from '../support/emulatorUser.mts';
import { setUpEmulatorUsers } from '../support/emulatorUsers.mts';
import { createJourneyWithStep } from '../support/journeyWithStep.mts';
import { switchAccount } from '../support/signedInFirebase.mts';
import { findFilesOf, findPathsWith, readDocumentsWith } from '../support/storedTraces.mts';
import { readUsername } from '../support/storedUser.mts';

const createUsers = setUpEmulatorUsers();

const readReservationOwner = async (user: EmulatorUser, username: string): Promise<unknown> =>
  (await getDoc(doc(user.db, 'usernames', username))).data()?.userId;

const signInAgain = ({ auth, uid, email }: EmulatorUser, assertLoginExists?: () => Promise<void>) =>
  auth.ensureUser({ uid, email, displayName: 'Mina', assertLoginExists });

// One after the other: every deletion asks Storage for files, and the storage
// emulator can hang when it checks two requests at once.
describe('deleting the data of an account', () => {
  it('removes everything that can be found, and nothing of other people', async () => {
    const account = await createAccountWithEverything(createUsers);
    const { leaver, traces } = account;
    const documentsOfOthers = await readDocumentsOfOthers(account);
    expect(await findFilesOf(leaver.uid)).toHaveLength(3);

    await leaver.accountDeletion.deleteAccountData(leaver.uid);
    expect(await findPathsWith(traces)).toEqual(
      [...getPathsThatStay(account), getPrivateAccountPath(leaver)].sort(),
    );
    expect(await findFilesOf(leaver.uid)).toEqual([]);

    await leaver.accountDeletion.removeDeletionMark(leaver.uid);
    expect(await findPathsWith(traces)).toEqual(getPathsThatStay(account));
    await expectOthersLoseNothing(account, documentsOfOthers);
  });

  it('takes reactions back from private steps whose counts are too low', async () => {
    const [leaver, author] = await createUsers('leaver', 'author');
    const { step, journeyId } = await createJourneyWithStep(author);
    await leaver.reactions.setStepLiked(step.id, true);
    await leaver.comments.addComment(step.id, 'First');
    await leaver.comments.addComment(step.id, 'Second');
    await author.comments.addComment(step.id, 'Thanks');
    await author.profiles.updateJourney(journeyId, { isPrivate: true });
    await patchAsAdmin(`posts/${step.id}`, { likesCount: 0, commentsCount: 1 });

    await leaver.accountDeletion.deleteAccountData(leaver.uid);
    expect(await author.posts.getStep(step.id)).toMatchObject({ likesCount: 0, commentsCount: 0 });
    expect(await author.comments.getComments(step.id)).toMatchObject([{ content: 'Thanks' }]);
    expect(await findPathsWith([leaver.uid])).toEqual([`users/${leaver.uid}/private/account`]);
  });

  it('changes nothing while another account is signed in', async () => {
    const [leaver, other] = await createUsers('leaver', 'other');
    await Promise.all([createJourneyWithStep(leaver), createJourneyWithStep(other)]);
    const { accountDeletion } = leaver;
    const before = await readDocumentsWith([leaver.uid, other.uid]);
    expect(Object.keys(before)).toContain(getPrivateAccountPath(other));
    await switchAccount(leaver, other);

    await expect(accountDeletion.deleteAccountData(leaver.uid)).rejects.toThrow(
      AccountChangedError,
    );
    await expect(accountDeletion.removeDeletionMark(leaver.uid)).rejects.toThrow(
      AccountChangedError,
    );
    await expect(accountDeletion.restoreDeletionMark(leaver.uid)).rejects.toThrow(
      AccountChangedError,
    );
    expect(await readDocumentsWith([leaver.uid, other.uid])).toEqual(before);
  });
});

describe('the username of a deleted account', () => {
  it('is free for somebody else', async () => {
    const [leaver, other] = await createUsers('leaver', 'other');
    const username = await readUsername(leaver);
    await leaver.accountDeletion.deleteAccountData(leaver.uid);

    expect((await other.usernames.checkUsername(username)).status).toBe('available');
    expect(await other.usernames.chooseUsername(username)).toBe(username);
    expect(await readReservationOwner(other, username)).toBe(other.uid);
  });

  it.each(['', 'a/b', '__old__', null])('can be the unusable old name %j', async (oldName) => {
    const [leaver] = await createUsers('leaver');
    await deleteAsAdmin(`usernames/${await readUsername(leaver)}`);
    await patchAsAdmin(`users/${leaver.uid}`, { username: oldName });

    await leaver.accountDeletion.deleteAccountData(leaver.uid);
    expect(await leaver.profiles.getProfile(leaver.uid)).toBeNull();
  });

  it('stays reserved for somebody who shares the name', async () => {
    const [holder, leaver] = await createUsers('holder', 'leaver');
    const sharedName = await readUsername(holder);
    await patchAsAdmin(`users/${leaver.uid}`, { username: sharedName });

    await leaver.accountDeletion.deleteAccountData(leaver.uid);
    expect(await readReservationOwner(holder, sharedName)).toBe(holder.uid);
  });
});

describe('signing in while an account is being deleted', () => {
  it('is refused until the mark is gone, and makes no new profile', async () => {
    const [leaver] = await createUsers('leaver');
    const { accountDeletion, profiles } = leaver;
    const expectRefused = async () => {
      const signIn = signInAgain(leaver);
      await expect(signIn).rejects.toBeInstanceOf(AccountDeletionUnfinishedError);
      await expect(signIn).rejects.toMatchObject({ code: 'account-deletion-unfinished' });
    };

    await accountDeletion.deleteAccountData(leaver.uid);
    await expectRefused();
    expect(await profiles.getProfile(leaver.uid)).toBeNull();

    // The login could not be deleted.
    await accountDeletion.removeDeletionMark(leaver.uid);
    await accountDeletion.restoreDeletionMark(leaver.uid);
    await expectRefused();
    expect(await profiles.getProfile(leaver.uid)).toBeNull();

    await accountDeletion.removeDeletionMark(leaver.uid);
    expect(await signInAgain(leaver)).toMatchObject({ id: leaver.uid, stepsCount: 0 });

    // Stopped right after the mark was made, so the profile is still there.
    await accountDeletion.restoreDeletionMark(leaver.uid);
    await expectRefused();
    expect(await profiles.getProfile(leaver.uid)).not.toBeNull();
  });

  // Needs the real SDK: inside a transaction, an error of Firebase Auth never comes back.
  it('makes no new profile when another device deleted the login', async () => {
    const [leaver] = await createUsers('leaver');
    await leaver.accountDeletion.deleteAccountData(leaver.uid);
    await leaver.accountDeletion.removeDeletionMark(leaver.uid);

    const loginIsGone = new FirebaseError('auth/user-token-expired', 'The login was deleted');
    await expect(signInAgain(leaver, () => Promise.reject(loginIsGone))).rejects.toBe(loginIsGone);
    expect(await findPathsWith([leaver.uid])).toEqual([]);
  });
});
