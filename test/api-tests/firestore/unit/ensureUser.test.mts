import { FirebaseError } from 'firebase/app';
import type { DocumentData } from 'firebase/firestore';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AccountDeletionUnfinishedError } from '../../../../packages/shared-api-controllers/src/firestore/accountDeletionErrors.mts';
import { FirestoreAuthController } from '../../../../packages/shared-api-controllers/src/firestore/FirestoreAuthController.mts';
import { recordTransactions } from '../support/recordedTransactions.mts';
import { createUnreachableFirebase } from '../support/unreachableFirebase.mts';

const mocks = vi.hoisted(() => ({ assertLoginExists: vi.fn(), runTransaction: vi.fn() }));

vi.mock('firebase/firestore', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  runTransaction: mocks.runTransaction,
}));

const firebase = createUnreachableFirebase();
const auth = new FirestoreAuthController(firebase);

const signIn = () =>
  auth.ensureUser({
    uid: 'mina',
    email: 'mina@example.com',
    assertLoginExists: mocks.assertLoginExists,
  });

/** Every document has this content, or is missing without it. Returns what is saved. */
const storeDocuments = (content?: DocumentData) => {
  const { run, saved } = recordTransactions(content);
  mocks.runTransaction.mockImplementation(run);

  return saved;
};

beforeEach(() => {
  vi.resetAllMocks();
});

afterAll(() => firebase.dispose());

describe('the check that the login still exists', () => {
  it('comes before a new profile is saved', async () => {
    const saved = storeDocuments();
    mocks.assertLoginExists.mockImplementation(async () => {
      expect(saved.flat()).toEqual([]);
    });

    const { username } = await signIn();
    expect(mocks.assertLoginExists).toHaveBeenCalledOnce();
    expect(saved.flat().map(([method, path]) => [method, path])).toEqual([
      ['set', 'users/mina'],
      ['set', `usernames/${username}`],
      ['set', 'users/mina/private/account'],
    ]);
  });

  it('runs outside of the transactions, where its error would never come back', async () => {
    const { run } = recordTransactions();
    let isInTransaction = false;
    mocks.runTransaction.mockImplementation(async (db, update) => {
      isInTransaction = true;
      const result = await run(db, update);
      isInTransaction = false;

      return result;
    });
    mocks.assertLoginExists.mockImplementation(async () => {
      expect(isInTransaction).toBe(false);
    });

    await signIn();
    expect(mocks.assertLoginExists).toHaveBeenCalledOnce();
  });

  it('keeps a profile from being made when the login is gone', async () => {
    const saved = storeDocuments();
    const loginIsGone = new FirebaseError('auth/user-token-expired', 'The login was deleted');
    mocks.assertLoginExists.mockRejectedValue(loginIsGone);

    await expect(signIn()).rejects.toBe(loginIsGone);
    expect(saved.flat()).toEqual([]);
  });

  it('is left out for someone who has a profile', async () => {
    const saved = storeDocuments({ username: 'mina_bell' });

    expect(await signIn()).toMatchObject({ id: 'mina', username: 'mina_bell' });
    expect(mocks.assertLoginExists).not.toHaveBeenCalled();
    expect(saved.flat()).toEqual([]);
  });

  it('is left out while the account is being deleted', async () => {
    const saved = storeDocuments({ deletionStartedAt: new Date() });

    await expect(signIn()).rejects.toThrow(AccountDeletionUnfinishedError);
    expect(mocks.assertLoginExists).not.toHaveBeenCalled();
    expect(saved.flat()).toEqual([]);
  });
});
