import type { FirestoreContext } from '@base/shared-api-controllers/firestore';
import { FirebaseError } from 'firebase/app';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AccountChangedError } from '../../../../packages/shared-api-controllers/src/firestore/accountDeletionErrors.mts';
import { FirestoreAccountDeletionController } from '../../../../packages/shared-api-controllers/src/firestore/FirestoreAccountDeletionController.mts';

const mocks = vi.hoisted(() => ({
  deleteSteps: vi.fn(),
  deletePhotos: vi.fn(),
  markDeletionAsStarted: vi.fn(),
  deleteMarkedAccount: vi.fn(),
}));

vi.mock(
  '../../../../packages/shared-api-controllers/src/firestore/accountDeletionSteps.mts',
  () => ({ ACCOUNT_DELETION_STEPS: [mocks.deleteSteps, mocks.deletePhotos] }),
);
vi.mock(
  '../../../../packages/shared-api-controllers/src/firestore/accountDeletionMark.mts',
  () => ({
    markDeletionAsStarted: mocks.markDeletionAsStarted,
    deleteMarkedAccount: mocks.deleteMarkedAccount,
  }),
);

const session: { uid: string | null } = { uid: 'leaver' };
const accountDeletion = new FirestoreAccountDeletionController({
  db: {},
  storage: {},
  getCurrentUid: () => session.uid,
} as FirestoreContext);

const refused = new FirebaseError('permission-denied', 'Refused by the rules');
const offline = new FirebaseError('unavailable', 'No connection');

beforeEach(() => {
  vi.resetAllMocks();
  session.uid = 'leaver';
  mocks.deleteSteps.mockResolvedValue(false);
  mocks.deletePhotos.mockResolvedValue(false);
});

describe('the rounds of an account deletion', () => {
  it('mark the account first and end when nothing is found', async () => {
    const calls: string[] = [];
    mocks.markDeletionAsStarted.mockImplementation(async () => {
      calls.push('mark');
    });
    mocks.deleteSteps.mockImplementation(async () => {
      calls.push('steps');
      return false;
    });
    mocks.deletePhotos.mockImplementation(async () => {
      calls.push('photos');
      return false;
    });

    await accountDeletion.deleteAccountData('leaver');
    expect(calls).toEqual(['mark', 'steps', 'photos']);
    expect(mocks.markDeletionAsStarted).toHaveBeenCalledWith(expect.anything(), 'leaver');
    expect(mocks.deleteSteps).toHaveBeenCalledWith(expect.anything(), 'leaver');
  });

  it.each(['deleteSteps', 'deletePhotos'] as const)(
    'go on after %s found something',
    async (step) => {
      mocks[step].mockResolvedValueOnce(true);

      await accountDeletion.deleteAccountData('leaver');
      expect(mocks.deleteSteps).toHaveBeenCalledTimes(2);
      expect(mocks.deletePhotos).toHaveBeenCalledTimes(2);
    },
  );

  it('go on after the rules refused a change', async () => {
    mocks.deleteSteps.mockRejectedValueOnce(refused);

    await accountDeletion.deleteAccountData('leaver');
    expect(mocks.deleteSteps).toHaveBeenCalledTimes(2);
    expect(mocks.deletePhotos).toHaveBeenCalledOnce();
  });

  it('succeed when only the fifth finds nothing', async () => {
    Array.from({ length: 4 }).forEach(() => mocks.deleteSteps.mockResolvedValueOnce(true));

    await accountDeletion.deleteAccountData('leaver');
    expect(mocks.deleteSteps).toHaveBeenCalledTimes(5);
  });

  it('fail when the fifth still finds something', async () => {
    mocks.deleteSteps.mockResolvedValue(true);

    await expect(accountDeletion.deleteAccountData('leaver')).rejects.toThrow('keeps appearing');
    expect(mocks.deleteSteps).toHaveBeenCalledTimes(5);
  });

  it('fail when the rules still refuse a change in the fifth', async () => {
    mocks.deleteSteps.mockRejectedValue(refused);

    await expect(accountDeletion.deleteAccountData('leaver')).rejects.toBe(refused);
    expect(mocks.deleteSteps).toHaveBeenCalledTimes(5);
  });

  it('stop at once without a connection', async () => {
    mocks.deleteSteps.mockRejectedValueOnce(offline);

    await expect(accountDeletion.deleteAccountData('leaver')).rejects.toBe(offline);
    expect(mocks.deleteSteps).toHaveBeenCalledOnce();
    expect(mocks.deletePhotos).not.toHaveBeenCalled();
  });

  it('do not start when the mark cannot be saved', async () => {
    mocks.markDeletionAsStarted.mockRejectedValueOnce(offline);

    await expect(accountDeletion.deleteAccountData('leaver')).rejects.toBe(offline);
    expect(mocks.deleteSteps).not.toHaveBeenCalled();
  });
});

it('the deletion mark is removed and restored for the given user', async () => {
  await accountDeletion.removeDeletionMark('leaver');
  expect(mocks.deleteMarkedAccount).toHaveBeenCalledWith(expect.anything(), 'leaver');
  expect(mocks.markDeletionAsStarted).not.toHaveBeenCalled();

  await accountDeletion.restoreDeletionMark('leaver');
  expect(mocks.markDeletionAsStarted).toHaveBeenCalledWith(expect.anything(), 'leaver');
});

// Another tab can switch the app to another account at any moment.
describe('an account deletion while another account is signed in', () => {
  it.each(['somebody-else', null])('does nothing when it is %s', async (signedInUid) => {
    session.uid = signedInUid;

    await expect(accountDeletion.deleteAccountData('leaver')).rejects.toThrow(AccountChangedError);
    await expect(accountDeletion.removeDeletionMark('leaver')).rejects.toThrow(AccountChangedError);
    await expect(accountDeletion.restoreDeletionMark('leaver')).rejects.toThrow(
      AccountChangedError,
    );
    expect(mocks.markDeletionAsStarted).not.toHaveBeenCalled();
    expect(mocks.deleteMarkedAccount).not.toHaveBeenCalled();
    expect(mocks.deleteSteps).not.toHaveBeenCalled();
  });

  it('stops before the next step', async () => {
    mocks.deleteSteps.mockImplementation(async () => {
      session.uid = 'somebody-else';
      return true;
    });

    await expect(accountDeletion.deleteAccountData('leaver')).rejects.toMatchObject({
      code: 'account-changed',
    });
    expect(mocks.deleteSteps).toHaveBeenCalledOnce();
    expect(mocks.deletePhotos).not.toHaveBeenCalled();
  });

  it('names the switch as the reason when the rules then refuse a change', async () => {
    mocks.markDeletionAsStarted.mockImplementation(async () => {
      session.uid = 'somebody-else';
      throw refused;
    });

    await expect(accountDeletion.restoreDeletionMark('leaver')).rejects.toMatchObject({
      code: 'account-changed',
    });
  });

  it('gives the steps a context that fails from then on', async () => {
    await accountDeletion.deleteAccountData('leaver');
    const accountCtx: FirestoreContext = mocks.deleteSteps.mock.calls[0][0];
    expect(accountCtx.getCurrentUid()).toBe('leaver');

    session.uid = 'somebody-else';
    expect(() => accountCtx.getCurrentUid()).toThrow(AccountChangedError);
  });
});
