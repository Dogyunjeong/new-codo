import type { User as FirebaseUser } from 'firebase/auth';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { deleteAccountForGood, leaveEndedSession } from './accountDeletion';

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

describe('a session that ended while deleting', () => {
  // A password changed elsewhere and a lost answer look the same.
  it.each([
    ['auth/user-token-expired', 'auth/user-token-expired'],
    ['auth/network-request-failed', 'auth/user-token-expired'],
    ['auth/network-request-failed', 'auth/invalid-refresh-token'],
  ])('signs out and stays unfinished (%s, then %s)', async (deletionCode, refreshCode) => {
    mocks.deleteUser.mockRejectedValueOnce({ code: deletionCode });
    mocks.getIdToken.mockRejectedValueOnce({ code: refreshCode });

    await expect(deleteAccountForGood(withoutAppleCode)).rejects.toMatchObject({
      failedStep: 'login',
      reason: 'sessionEnded',
    });

    expect(mocks.getIdToken).toHaveBeenCalledWith(true);
    expect(mocks.steps.slice(-2)).toEqual(['restoreDeletionMark', 'signOut']);
    expect(mocks.rememberStartedDeletion).toHaveBeenLastCalledWith('robin', 'contentDeleted');
  });

  it('is still the reason when Firebase has signed out by itself', async () => {
    mocks.deleteUser.mockImplementationOnce(async () => {
      mocks.auth.currentUser = null;
      throw { code: 'auth/user-token-expired' };
    });
    mocks.getIdToken.mockRejectedValueOnce({ code: 'auth/user-token-expired' });

    await expect(deleteAccountForGood(withoutAppleCode)).rejects.toMatchObject({
      reason: 'sessionEnded',
    });

    expect(mocks.signOut).not.toHaveBeenCalled();
  });

  it('is not assumed without a connection', async () => {
    mocks.deleteUser.mockRejectedValueOnce({ code: 'auth/network-request-failed' });
    mocks.getIdToken.mockRejectedValueOnce({ code: 'auth/network-request-failed' });

    await expect(deleteAccountForGood(withoutAppleCode)).rejects.toMatchObject({
      failedStep: 'login',
      reason: 'offline',
    });

    expect(mocks.signOut).not.toHaveBeenCalled();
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
    ]);
  });
});

describe('leaveEndedSession', () => {
  it('stays after a mistyped password when the login deletion never arrived', async () => {
    mocks.deleteUser.mockRejectedValueOnce({ code: 'auth/network-request-failed' });
    mocks.getIdToken.mockRejectedValueOnce({ code: 'auth/network-request-failed' });
    mocks.restoreDeletionMark.mockRejectedValueOnce({ code: 'unavailable' });
    await expect(deleteAccountForGood(withoutAppleCode)).rejects.toMatchObject({
      reason: 'offline',
    });
    mocks.storedDeletion.value = 'contentDeleted';
    mocks.steps.length = 0;

    await expect(leaveEndedSession(emailUser)).resolves.toBe(false);

    // The first try could not put the mark back.
    expect(mocks.steps).toEqual(['restoreDeletionMark']);
  });

  it('signs out when the password was changed elsewhere', async () => {
    mocks.storedDeletion.value = 'contentDeleted';
    mocks.getIdToken.mockRejectedValueOnce({ code: 'auth/user-token-expired' });

    await expect(leaveEndedSession(emailUser)).resolves.toBe(true);

    expect(mocks.steps).toEqual(['restoreDeletionMark', 'signOut']);
  });

  it('never marks an account that nobody began to delete', async () => {
    await expect(leaveEndedSession(emailUser)).resolves.toBe(false);

    expect(mocks.steps).toEqual([]);
  });

  it('stays without a connection', async () => {
    mocks.getIdToken.mockRejectedValueOnce({ code: 'auth/network-request-failed' });

    await expect(leaveEndedSession(emailUser)).resolves.toBe(false);

    expect(mocks.signOut).not.toHaveBeenCalled();
  });

  it('does not sign out somebody else', async () => {
    mocks.auth.currentUser = otherUser;
    mocks.getIdToken.mockRejectedValueOnce({ code: 'auth/user-token-expired' });

    await expect(leaveEndedSession(emailUser)).resolves.toBe(true);

    expect(mocks.signOut).not.toHaveBeenCalled();
  });
});
