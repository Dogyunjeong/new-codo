import { FirebaseError } from 'firebase/app';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createAccountWithEverything,
  expectOthersLoseNothing,
  getPathsThatStay,
  getPrivateAccountPath,
  readDocumentsOfOthers,
  type AccountWithEverything,
} from '../support/accountWithEverything.mts';
import type { EmulatorUser } from '../support/emulatorUser.mts';
import { setUpEmulatorUsers } from '../support/emulatorUsers.mts';
import { createJourneyWithStep } from '../support/journeyWithStep.mts';
import { switchAccount } from '../support/signedInFirebase.mts';
import {
  deleteFilesOf,
  findFilesOf,
  findPathsWith,
  readDocumentsWith,
  storePhotosOf,
} from '../support/storedTraces.mts';
import { removeRequestHooks, requestHooks } from '../support/watchedFirebase.mts';

vi.mock('firebase/firestore', async (importOriginal) => {
  const { watchFirestore } = await import('../support/watchedFirebase.mts');
  return watchFirestore(await importOriginal());
});

vi.mock('firebase/storage', async (importOriginal) => {
  const { watchStorage } = await import('../support/watchedFirebase.mts');
  return watchStorage(await importOriginal());
});

const createUsers = setUpEmulatorUsers();

afterEach(removeRequestHooks);

/** Many deletions of one account, each with many requests. */
const MANY_TRIES_TIMEOUT_MS = 120_000;

/** Stops one try of a deletion. The first try must save the mark, and every try saves more. */
interface Interruption {
  errorCode: string;
  start: () => void;
  end: () => Promise<void>;
}

/** The next change is saved, but its answer and everything after it gets lost. */
const createLostConnection = (): Interruption => ({
  errorCode: 'unavailable',
  start: () => {
    let isLost = false;

    const failWhenLost = (): void => {
      if (isLost) {
        throw new FirebaseError('unavailable', 'connection lost');
      }
    };

    requestHooks.before = async () => failWhenLost();
    requestHooks.after = async (_name, isChange) => {
      isLost = isLost || isChange;
      failWhenLost();
    };
  },
  end: async () => removeRequestHooks(),
});

/** Another tab signs in to another account, and this app then uses it too. */
const createSwitch = (leaver: EmulatorUser, start: () => void): Interruption => ({
  errorCode: 'account-changed',
  start,
  end: async () => {
    removeRequestHooks();
    await switchAccount(leaver, leaver);
  },
});

const createSwitchAfterNextChange = ({ leaver, friend }: AccountWithEverything): Interruption =>
  createSwitch(leaver, () => {
    let isSwitched = false;

    requestHooks.after = async (_name, isChange) => {
      if (!isChange || isSwitched) {
        return;
      }

      isSwitched = true;
      await switchAccount(leaver, friend);
    };
  });

/**
 * Too late for the last check, so a change is sent in the name of the other account.
 * The rules can refuse that one, so each try lets one more change pass before it.
 */
const createSwitchBeforeLaterChange = ({ leaver, friend }: AccountWithEverything): Interruption => {
  let changesToSave = 0;

  return createSwitch(leaver, () => {
    changesToSave += 1;
    let changesLeft = changesToSave;

    requestHooks.beforeChange = async () => {
      if (changesLeft === 0) {
        await switchAccount(leaver, friend);
      }

      changesLeft -= 1;
    };
  });
};

const isDeletionFinished = async (leaver: EmulatorUser, errorCode: string): Promise<boolean> => {
  try {
    await leaver.accountDeletion.deleteAccountData(leaver.uid);
    return true;
  } catch (error) {
    expect(error).toMatchObject({ code: errorCode });
    return false;
  }
};

/** Returns how many tries were interrupted before one of them had nothing left to change. */
const deleteBitByBit = async (
  leaver: EmulatorUser,
  interruption: Interruption,
): Promise<number> => {
  interruption.start();
  const isFinished = await isDeletionFinished(leaver, interruption.errorCode);
  await interruption.end();

  if (isFinished) {
    return 0;
  }

  await expect(
    leaver.auth.ensureUser({ uid: leaver.uid, email: leaver.email, displayName: 'Mina' }),
  ).rejects.toMatchObject({ code: 'account-deletion-unfinished' });

  return 1 + (await deleteBitByBit(leaver, interruption));
};

const expectNothingLeft = async (account: AccountWithEverything): Promise<void> => {
  expect(await findPathsWith(account.traces)).toEqual(
    [...getPathsThatStay(account), getPrivateAccountPath(account.leaver)].sort(),
  );
  expect(await findFilesOf(account.leaver.uid)).toEqual([]);
};

describe('an interrupted account deletion', () => {
  it.each<[string, number, (account: AccountWithEverything) => Interruption]>([
    ['the connection is lost after every single change', 15, createLostConnection],
    ['another account signs in after every single change', 15, createSwitchAfterNextChange],
    ['another account signs in right before a change', 5, createSwitchBeforeLaterChange],
  ])(
    'can go on when %s',
    async (_name, leastTries, createInterruption) => {
      const account = await createAccountWithEverything(createUsers);
      const documentsOfOthers = await readDocumentsOfOthers(account);

      const interruptedTries = await deleteBitByBit(account.leaver, createInterruption(account));
      expect(interruptedTries).toBeGreaterThan(leastTries);
      await expectNothingLeft(account);
      await expectOthersLoseNothing(account, documentsOfOthers);
    },
    MANY_TRIES_TIMEOUT_MS,
  );

  it.each(['deleteAccountData', 'removeDeletionMark', 'restoreDeletionMark'] as const)(
    'changes neither account when another one signs in right before the first change of %s',
    async (method) => {
      const [leaver, other] = await createUsers('leaver', 'other');
      const before = await readDocumentsWith([leaver.uid, other.uid]);
      requestHooks.beforeChange = () => switchAccount(leaver, other);

      await expect(leaver.accountDeletion[method](leaver.uid)).rejects.toMatchObject({
        code: 'account-changed',
      });
      expect(await readDocumentsWith([leaver.uid, other.uid])).toEqual(before);
    },
  );
});

// The second run of a transaction may not delete what the first one already deleted.
describe('an account deletion whose transactions all run twice', () => {
  it('deletes own content', async () => {
    const [leaver, opponent] = await createUsers('leaver', 'opponent');
    await createJourneyWithStep(leaver);
    await leaver.safety.blockUser(opponent.uid);

    requestHooks.isEveryTransactionRepeated = true;
    await leaver.accountDeletion.deleteAccountData(leaver.uid);
    expect(await findPathsWith([leaver.uid])).toEqual([`users/${leaver.uid}/private/account`]);
  });

  it('lowers the counts of a private step only once', async () => {
    const [leaver, author] = await createUsers('leaver', 'author');
    const { step, journeyId } = await createJourneyWithStep(author);
    await Promise.all([
      leaver.reactions.setStepLiked(step.id, true),
      author.reactions.setStepLiked(step.id, true),
    ]);
    await leaver.comments.addComment(step.id, 'Nice');
    await author.comments.addComment(step.id, 'Thanks');
    await author.profiles.updateJourney(journeyId, { isPrivate: true });

    requestHooks.isEveryTransactionRepeated = true;
    await leaver.accountDeletion.deleteAccountData(leaver.uid);
    expect(await author.posts.getStep(step.id)).toMatchObject({ likesCount: 1, commentsCount: 1 });
  });
});

describe('an account deletion that has trouble with a photo', () => {
  const createLeaverWithPhoto = async (): Promise<EmulatorUser> => {
    const [leaver] = await createUsers('leaver');
    await storePhotosOf(leaver.uid, ['photo.png']);
    return leaver;
  };

  it('fails while the photo cannot be deleted', async () => {
    const leaver = await createLeaverWithPhoto();
    requestHooks.before = async (name) => {
      if (name === 'deleteObject') {
        throw new FirebaseError('storage/unknown', 'Storage is down');
      }
    };

    await expect(leaver.accountDeletion.deleteAccountData(leaver.uid)).rejects.toMatchObject({
      code: 'storage/unknown',
    });

    removeRequestHooks();
    await leaver.accountDeletion.deleteAccountData(leaver.uid);
    expect(await findFilesOf(leaver.uid)).toEqual([]);
  });

  it('goes on when the photo is already gone', async () => {
    const leaver = await createLeaverWithPhoto();
    const deletedFirst = vi.fn();
    requestHooks.before = async (name) => {
      if (name === 'deleteObject') {
        await deleteFilesOf(leaver.uid);
        deletedFirst();
      }
    };

    await leaver.accountDeletion.deleteAccountData(leaver.uid);
    expect(deletedFirst).toHaveBeenCalledOnce();
    expect(await findFilesOf(leaver.uid)).toEqual([]);
  });
});
