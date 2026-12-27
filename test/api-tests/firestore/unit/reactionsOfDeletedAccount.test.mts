import { FirebaseError } from 'firebase/app';
import { doc, increment } from 'firebase/firestore';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { removeReactionsOfUser } from '../../../../packages/shared-api-controllers/src/firestore/reactionsOfDeletedAccount.mts';
import { recordTransactions } from '../support/recordedTransactions.mts';
import { createUnreachableFirebase } from '../support/unreachableFirebase.mts';

const mocks = vi.hoisted(() => ({
  getDocFromServer: vi.fn(),
  getDocsFromServer: vi.fn(),
  runTransaction: vi.fn(),
}));

vi.mock('firebase/firestore', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...mocks,
}));

const firebase = createUnreachableFirebase();
let transactions = recordTransactions();

const refused = new FirebaseError('permission-denied', 'Refused by the rules');
const offline = new FirebaseError('unavailable', 'No connection');

const LIKE = 'posts/step/likes/leaver';

const storeReactions = (...paths: string[]): void => {
  mocks.getDocsFromServer.mockResolvedValue({
    docs: paths.map((path) => ({ ref: doc(firebase.db, path) })),
  });
};

beforeEach(() => {
  vi.resetAllMocks();
  transactions = recordTransactions();
  mocks.runTransaction.mockImplementation(transactions.run);
});

afterAll(() => firebase.dispose());

describe('taking back likes and comments', () => {
  it('has nothing to do for someone without any', async () => {
    storeReactions();

    expect(await removeReactionsOfUser(firebase, 'leaver', 'likes')).toBe(false);
    expect(mocks.getDocFromServer).not.toHaveBeenCalled();
    expect(transactions.saved).toEqual([]);
  });

  it('changes no count when the step is gone', async () => {
    storeReactions(LIKE);
    mocks.getDocFromServer.mockResolvedValue({ exists: () => false });

    expect(await removeReactionsOfUser(firebase, 'leaver', 'likes')).toBe(true);
    expect(transactions.saved).toEqual([[['delete', LIKE]]]);
  });

  it('lowers the count of a private step by one', async () => {
    storeReactions(LIKE);
    mocks.getDocFromServer.mockRejectedValue(refused);

    expect(await removeReactionsOfUser(firebase, 'leaver', 'likes')).toBe(true);
    expect(transactions.saved).toEqual([
      [
        ['delete', LIKE],
        ['update', 'posts/step', { likesCount: increment(-1) }],
      ],
    ]);
  });

  it('names each comment it deletes from a private step', async () => {
    storeReactions('posts/step/comments/first', 'posts/step/comments/second');
    mocks.getDocFromServer.mockRejectedValue(refused);

    await removeReactionsOfUser(firebase, 'leaver', 'comments');
    expect(transactions.saved).toEqual(
      ['first', 'second'].map((commentId) => [
        ['set', 'users/leaver/private/account', { deletedCommentId: commentId }, { merge: true }],
        ['delete', `posts/step/comments/${commentId}`],
        ['update', 'posts/step', { commentsCount: increment(-1) }],
      ]),
    );
  });

  it('sets the count of a private step to 0 when the rules refuse one less', async () => {
    storeReactions(LIKE);
    mocks.getDocFromServer.mockRejectedValue(refused);
    mocks.runTransaction.mockRejectedValueOnce(refused);

    await removeReactionsOfUser(firebase, 'leaver', 'likes');
    expect(transactions.saved).toEqual([
      [
        ['delete', LIKE],
        ['update', 'posts/step', { likesCount: 0 }],
      ],
    ]);
  });

  it('looks up each step only once', async () => {
    storeReactions('posts/a/comments/1', 'posts/b/comments/2', 'posts/a/comments/3');
    mocks.getDocFromServer.mockResolvedValue({ exists: () => false });

    await removeReactionsOfUser(firebase, 'leaver', 'comments');
    expect(mocks.getDocFromServer.mock.calls.map(([postRef]) => postRef.path)).toEqual([
      'posts/a',
      'posts/b',
    ]);
    expect(transactions.saved.flat()).toHaveLength(3);
  });
});

// Taken for a refusal, a lost connection would set counts to 0 that were right.
describe('taking back likes without a connection', () => {
  it('fails while it looks up the step', async () => {
    storeReactions(LIKE);
    mocks.getDocFromServer.mockRejectedValue(offline);

    await expect(removeReactionsOfUser(firebase, 'leaver', 'likes')).rejects.toBe(offline);
    expect(mocks.runTransaction).not.toHaveBeenCalled();
  });

  it('fails while it lowers the count', async () => {
    storeReactions(LIKE);
    mocks.getDocFromServer.mockRejectedValue(refused);
    mocks.runTransaction.mockRejectedValue(offline);

    await expect(removeReactionsOfUser(firebase, 'leaver', 'likes')).rejects.toBe(offline);
    expect(mocks.runTransaction).toHaveBeenCalledOnce();
  });
});
