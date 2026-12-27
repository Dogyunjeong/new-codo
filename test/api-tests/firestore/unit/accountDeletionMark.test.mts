import type { DocumentData, DocumentSnapshot } from 'firebase/firestore';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  deleteMarkedAccount,
  isDeletionStarted,
  markDeletionAsStarted,
} from '../../../../packages/shared-api-controllers/src/firestore/accountDeletionMark.mts';
import { recordTransactions } from '../support/recordedTransactions.mts';
import { createUnreachableFirebase } from '../support/unreachableFirebase.mts';

const mocks = vi.hoisted(() => ({ runTransaction: vi.fn() }));

vi.mock('firebase/firestore', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  runTransaction: mocks.runTransaction,
}));

const firebase = createUnreachableFirebase();

/** Returns what is saved from then on. */
const storeAccount = (account?: DocumentData) => {
  const { run, saved } = recordTransactions(account);
  mocks.runTransaction.mockImplementation(run);

  return saved;
};

beforeEach(() => {
  vi.resetAllMocks();
});

afterAll(() => firebase.dispose());

describe('the mark of a started account deletion', () => {
  it.each<[string, DocumentData | undefined, boolean]>([
    ['a missing account', undefined, false],
    ['an account that nobody deletes', { email: 'mina@example.com' }, false],
    ['a marked account', { deletionStartedAt: new Date() }, true],
  ])('is looked up in %s', (_name, account, isStarted) => {
    expect(isDeletionStarted({ data: () => account } as DocumentSnapshot)).toBe(isStarted);
  });

  it.each<[string, DocumentData | undefined]>([
    ['a missing account', undefined],
    ['an account, whose email stays', { email: 'mina@example.com' }],
  ])('is added to %s', async (_name, account) => {
    const saved = storeAccount(account);

    await markDeletionAsStarted(firebase, 'leaver');
    expect(saved.flat()).toEqual([
      [
        'set',
        'users/leaver/private/account',
        { deletionStartedAt: expect.any(Date) },
        { merge: true },
      ],
    ]);
  });

  it('keeps the date of the first time', async () => {
    const saved = storeAccount({ deletionStartedAt: new Date('2026-12-01') });

    await markDeletionAsStarted(firebase, 'leaver');
    expect(saved.flat()).toEqual([]);
  });

  it('is deleted together with the private account', async () => {
    const saved = storeAccount();

    await deleteMarkedAccount(firebase, 'leaver');
    expect(saved.flat()).toEqual([['delete', 'users/leaver/private/account']]);
  });
});
