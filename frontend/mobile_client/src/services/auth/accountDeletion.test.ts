import type { User as FirebaseUser } from 'firebase/auth';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { checkLoginAfterFailedIdentity, deleteAccountForGood } from './accountDeletion';

const mocks = vi.hoisted(() => {
  const steps: string[] = [];
  const createStep = (name: string) =>
    vi.fn(async (..._parameters: unknown[]): Promise<void> => {
      steps.push(name);
    });

  return {
    steps,
    auth: { currentUser: null as unknown },
    storedDeletion: { value: null as string | null },
    signOut: createStep('signOut'),
    revokeAppleAccess: createStep('revokeAppleAccess'),
    deleteAccountData: createStep('deleteAccountData'),
    removeDeletionMark: createStep('removeDeletionMark'),
    restoreDeletionMark: createStep('restoreDeletionMark'),
    deleteUser: createStep('deleteUser'),
    getIdToken: vi.fn(async (_isForced?: boolean) => 'token'),
    rememberStartedDeletion: vi.fn(async (_uid: string, startedDeletion: string) => {
      steps.push(`remember ${startedDeletion}`);
    }),
  };
});

vi.mock('firebase/auth', () => ({ deleteUser: mocks.deleteUser, signOut: mocks.signOut }));
vi.mock('../firebase/firebase.init', () => ({ getFirebaseAuth: () => mocks.auth }));
vi.mock('../api/ApiClientManager', () => ({
  ApiClientManager: { getInstance: () => ({ accountDeletionController: mocks }) },
}));
vi.mock('./identityConfirmation', () => ({
  isLinkedToApple: ({ providerData }: FirebaseUser) =>
    providerData.some(({ providerId }) => providerId === 'apple.com'),
}));
vi.mock('./revokeAppleAccess', () => ({ revokeAppleAccess: mocks.revokeAppleAccess }));
vi.mock('./startedDeletion', () => ({
  rememberStartedDeletion: mocks.rememberStartedDeletion,
  readStartedDeletion: async () => mocks.storedDeletion.value,
}));

const createFirebaseUser = (...providerIds: string[]): FirebaseUser =>
  ({
    uid: 'robin',
    providerData: providerIds.map((providerId) => ({ providerId })),
    getIdToken: mocks.getIdToken,
  }) as unknown as FirebaseUser;

const emailUser = createFirebaseUser('password');
const appleUser = createFirebaseUser('apple.com');
const otherUser = { ...emailUser, uid: 'sam' };
const withoutAppleCode = { userId: 'robin', appleAuthorizationCode: null };
const withAppleCode = { userId: 'robin', appleAuthorizationCode: 'apple-code' };

const switchToOtherAccount = async () => {
  mocks.auth.currentUser = otherUser;
};

const DELETION_STEPS = [
  'remember started',
  'deleteAccountData',
  'remember contentDeleted',
  'removeDeletionMark',
  'remember loginDeletionSent',
  'deleteUser',
];

beforeEach(() => {
  mocks.steps.length = 0;
  mocks.storedDeletion.value = null;
  mocks.auth.currentUser = emailUser;
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

describe('the order of the steps', () => {
  it('deletes the content before the login', async () => {
    await expect(deleteAccountForGood(withoutAppleCode)).resolves.toEqual({
      isAppleAccessLeft: false,
    });

    expect(mocks.steps).toEqual(DELETION_STEPS);
  });

  it('takes back the access to Apple first', async () => {
    mocks.auth.currentUser = appleUser;

    await expect(deleteAccountForGood(withAppleCode)).resolves.toEqual({
      isAppleAccessLeft: false,
    });

    expect(mocks.steps).toEqual(['revokeAppleAccess', ...DELETION_STEPS]);
    expect(mocks.revokeAppleAccess).toHaveBeenCalledWith(appleUser, 'apple-code');
  });
});

describe('access to Apple that could not be taken back', () => {
  it('does not stop the deletion', async () => {
    mocks.auth.currentUser = appleUser;
    mocks.revokeAppleAccess.mockRejectedValueOnce(new Error('refused'));

    await expect(deleteAccountForGood(withAppleCode)).resolves.toEqual({
      isAppleAccessLeft: true,
    });

    expect(mocks.steps).toEqual(DELETION_STEPS);
  });

  it('is reported for someone who confirmed with a password', async () => {
    mocks.auth.currentUser = createFirebaseUser('password', 'apple.com');

    await expect(deleteAccountForGood(withoutAppleCode)).resolves.toEqual({
      isAppleAccessLeft: true,
    });

    expect(mocks.revokeAppleAccess).not.toHaveBeenCalled();
  });
});

describe('a step that fails', () => {
  it('keeps the login when content is left', async () => {
    mocks.deleteAccountData.mockRejectedValueOnce({ code: 'unavailable' });

    await expect(deleteAccountForGood(withoutAppleCode)).rejects.toMatchObject({
      name: 'AccountDeletionError',
      failedStep: 'content',
      reason: 'offline',
    });

    expect(mocks.steps).toEqual(['remember started']);
  });

  it('puts the mark back when the login could not be deleted', async () => {
    mocks.deleteUser.mockRejectedValueOnce({ code: 'auth/requires-recent-login' });

    await expect(deleteAccountForGood(withoutAppleCode)).rejects.toMatchObject({
      failedStep: 'login',
      reason: 'signInTooOld',
    });

    expect(mocks.steps).toEqual([
      'remember started',
      'deleteAccountData',
      'remember contentDeleted',
      'removeDeletionMark',
      'remember loginDeletionSent',
      'remember contentDeleted',
      'restoreDeletionMark',
    ]);
    expect(mocks.restoreDeletionMark).toHaveBeenCalledWith('robin');
  });

  it('does not delete the login while the mark is still there', async () => {
    mocks.removeDeletionMark.mockRejectedValueOnce({ code: 'unavailable' });

    await expect(deleteAccountForGood(withoutAppleCode)).rejects.toMatchObject({
      failedStep: 'login',
      reason: 'offline',
    });

    expect(mocks.deleteUser).not.toHaveBeenCalled();
  });

  it('reports why the login is left, not that the mark could not be put back', async () => {
    mocks.deleteUser.mockRejectedValueOnce({ code: 'auth/requires-recent-login' });
    mocks.restoreDeletionMark.mockRejectedValueOnce({ code: 'unavailable' });

    await expect(deleteAccountForGood(withoutAppleCode)).rejects.toMatchObject({
      failedStep: 'login',
      reason: 'signInTooOld',
    });
  });
});

describe('a login deletion whose answer was lost', () => {
  beforeEach(() => {
    mocks.deleteUser.mockRejectedValueOnce({ code: 'auth/network-request-failed' });
  });

  it.each(['auth/user-token-expired', 'auth/invalid-refresh-token'])(
    'counts as finished when the login is gone (%s)',
    async (code) => {
      mocks.getIdToken.mockRejectedValueOnce({ code });

      await expect(deleteAccountForGood(withoutAppleCode)).resolves.toEqual({
        isAppleAccessLeft: false,
      });

      expect(mocks.getIdToken).toHaveBeenCalledWith(true);
      expect(mocks.restoreDeletionMark).not.toHaveBeenCalled();
      expect(mocks.signOut).toHaveBeenCalledOnce();
    },
  );

  it('stays open, and remembered as sent, while nobody can tell', async () => {
    mocks.getIdToken.mockRejectedValueOnce({ code: 'auth/network-request-failed' });

    await expect(deleteAccountForGood(withoutAppleCode)).rejects.toMatchObject({
      failedStep: 'login',
      reason: 'offline',
    });

    expect(mocks.steps.slice(-2)).toEqual(['remember loginDeletionSent', 'restoreDeletionMark']);
  });
});

describe('an account that was switched in another tab', () => {
  it.each([['someone else', otherUser], ['nobody', null]])(
    'touches nothing when %s is signed in',
    async (_, currentUser) => {
      mocks.auth.currentUser = currentUser;

      await expect(deleteAccountForGood(withAppleCode)).rejects.toMatchObject({
        failedStep: 'start',
        reason: 'accountChanged',
      });

      expect(mocks.steps).toEqual([]);
    },
  );

  it('keeps both logins when it happens just before the login is deleted', async () => {
    mocks.removeDeletionMark.mockImplementationOnce(switchToOtherAccount);

    await expect(deleteAccountForGood(withoutAppleCode)).rejects.toMatchObject({
      failedStep: 'login',
      reason: 'accountChanged',
    });

    expect(mocks.deleteUser).not.toHaveBeenCalled();
    expect(mocks.signOut).not.toHaveBeenCalled();
  });

  it('is the reason for whatever error the data layer then throws', async () => {
    mocks.deleteAccountData.mockImplementationOnce(async () => {
      await switchToOtherAccount();
      throw { code: 'permission-denied' };
    });

    await expect(deleteAccountForGood(withoutAppleCode)).rejects.toMatchObject({
      failedStep: 'content',
      reason: 'accountChanged',
    });
  });

  it('only ever uses the id of the confirmed person', async () => {
    await deleteAccountForGood(withoutAppleCode);

    expect(mocks.deleteAccountData).toHaveBeenCalledWith('robin');
    expect(mocks.removeDeletionMark).toHaveBeenCalledWith('robin');
    expect(mocks.rememberStartedDeletion.mock.calls.map(([userId]) => userId)).toEqual([
      'robin',
      'robin',
      'robin',
    ]);
  });
});

describe('checkLoginAfterFailedIdentity', () => {
  it('finds a login that still exists', async () => {
    await expect(checkLoginAfterFailedIdentity(emailUser)).resolves.toBe('exists');
  });

  it('does not take a missing connection for a missing login', async () => {
    mocks.storedDeletion.value = 'loginDeletionSent';
    mocks.getIdToken.mockRejectedValueOnce({ code: 'auth/network-request-failed' });

    await expect(checkLoginAfterFailedIdentity(emailUser)).resolves.toBe('exists');
  });

  it.each([
    ['loginDeletionSent', 'deleted'],
    ['contentDeleted', 'signedOut'],
    [null, 'signedOut'],
  ])('with %s on the device, a missing login means %s', async (storedDeletion, login) => {
    mocks.storedDeletion.value = storedDeletion;
    mocks.getIdToken.mockRejectedValueOnce({ code: 'auth/user-token-expired' });

    await expect(checkLoginAfterFailedIdentity(emailUser)).resolves.toBe(login);
  });
});
