import { FirebaseError } from 'firebase/app';
import { doc, type DocumentReference } from 'firebase/firestore';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  deleteDocuments,
  runSignedInTransaction,
  updateDocuments,
} from '../../../../packages/shared-api-controllers/src/firestore/onlineWrites.mts';
import { recordTransactions } from '../support/recordedTransactions.mts';
import { createUnreachableFirebase } from '../support/unreachableFirebase.mts';

const mocks = vi.hoisted(() => ({ runTransaction: vi.fn() }));

vi.mock('firebase/firestore', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  runTransaction: mocks.runTransaction,
}));

const firebase = createUnreachableFirebase();
let transactions = recordTransactions();

const createRefs = (count: number): DocumentReference[] =>
  Array.from({ length: count }, (_, index) => doc(firebase.db, 'posts', `post-${index}`));

const getBatchSizes = (): number[] => transactions.saved.map((batch) => batch.length);

beforeEach(() => {
  vi.resetAllMocks();
  transactions = recordTransactions();
  mocks.runTransaction.mockImplementation(transactions.run);
});

afterAll(() => firebase.dispose());

describe('changing any number of documents', () => {
  it('deletes 400 at a time, and all of them', async () => {
    const refs = createRefs(801);

    await deleteDocuments(firebase, refs);
    expect(getBatchSizes()).toEqual([400, 400, 1]);
    expect(transactions.saved.flat()).toEqual(refs.map(({ path }) => ['delete', path]));
  });

  it('updates 400 at a time, each with its own changes', async () => {
    const updates = createRefs(401).map((ref, index) => ({ ref, changes: { position: index } }));

    await updateDocuments(firebase, updates);
    expect(getBatchSizes()).toEqual([400, 1]);
    expect(transactions.saved.flat()).toEqual(
      updates.map(({ ref, changes }) => ['update', ref.path, changes]),
    );
  });

  it('sends nothing for an empty list', async () => {
    await deleteDocuments(firebase, []);
    await updateDocuments(firebase, []);
    expect(mocks.runTransaction).not.toHaveBeenCalled();
  });

  it('stops at the first batch that fails', async () => {
    const offline = new FirebaseError('unavailable', 'No connection');
    mocks.runTransaction.mockRejectedValueOnce(offline);

    await expect(deleteDocuments(firebase, createRefs(801))).rejects.toBe(offline);
    expect(mocks.runTransaction).toHaveBeenCalledOnce();
  });
});

// The context of an account deletion throws once another account is signed in.
describe('the check of who is signed in', () => {
  const accountChanged = new Error('Another account is signed in');

  const throwAccountChanged = (): never => {
    throw accountChanged;
  };

  it('comes before every batch', async () => {
    const getCurrentUid = vi
      .fn<() => string>()
      .mockReturnValueOnce('leaver')
      .mockImplementation(throwAccountChanged);

    await expect(deleteDocuments({ ...firebase, getCurrentUid }, createRefs(801))).rejects.toBe(
      accountChanged,
    );
    expect(getBatchSizes()).toEqual([400]);
  });

  it('comes after everything the transaction reads', async () => {
    const [ref] = createRefs(1);
    const getCurrentUid = vi.fn<() => string>().mockReturnValue('leaver');

    const deleteAfterReading = runSignedInTransaction(
      { ...firebase, getCurrentUid },
      async (transaction) => {
        await transaction.get(ref);
        getCurrentUid.mockImplementation(throwAccountChanged);
        transaction.delete(ref);
      },
    );
    await expect(deleteAfterReading).rejects.toBe(accountChanged);
    expect(transactions.saved).toEqual([]);
  });
});
