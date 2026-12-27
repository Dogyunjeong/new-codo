import type { User as FirebaseUser } from 'firebase/auth';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './AuthService';

const mocks = vi.hoisted(() => ({
  AccountDeletionUnfinishedError: class extends Error {
    readonly code = 'account-deletion-unfinished';
  },
  storedValues: new Map<string, string>(),
  auth: { currentUser: null as unknown },
  ensureUser: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  getIdToken: vi.fn(),
}));

vi.mock('@base/shared-api-controllers/firestore', () => ({
  AccountDeletionUnfinishedError: mocks.AccountDeletionUnfinishedError,
}));
vi.mock('firebase/auth', () => ({
  deleteUser: vi.fn(),
  signOut: mocks.signOut,
  updateProfile: vi.fn(),
}));
vi.mock('../i18n', () => ({ i18next: { t: vi.fn() } }));
vi.mock('./api/ApiClientManager', () => ({
  ApiClientManager: { getInstance: () => ({ authController: { ensureUser: mocks.ensureUser } }) },
}));
vi.mock('./auth/AppleAuthService', () => ({ AppleAuthService: {} }));
vi.mock('./auth/BiometricAuthService', () => ({
  BiometricAuthService: { isBiometricEnabled: async () => false },
}));
vi.mock('./auth/EmailAuthService', () => ({
  EmailAuthService: { signIn: mocks.signInWithPassword },
}));
vi.mock('./auth/GoogleAuthService', () => ({ GoogleAuthService: {} }));
vi.mock('./firebase/firebase.init', () => ({ getFirebaseAuth: () => mocks.auth }));
vi.mock('./storage/keyValueStore', () => ({
  keyValueStore: {
    getItemAsync: async (key: string) => mocks.storedValues.get(key) ?? null,
    setItemAsync: async (key: string, value: string) => {
      mocks.storedValues.set(key, value);
    },
    deleteItemAsync: async (key: string) => {
      mocks.storedValues.delete(key);
    },
  },
}));

const RECORD_KEY = 'started_deletion_robin';
const PROFILE = { username: 'robin', isUsernameChosen: true };

const firebaseUser = {
  uid: 'robin',
  email: 'robin@example.com',
  providerData: [{ providerId: 'password' }],
  getIdToken: mocks.getIdToken,
} as unknown as FirebaseUser;

const authService = AuthService.getInstance();

beforeEach(() => {
  mocks.storedValues.clear();
  mocks.auth.currentUser = firebaseUser;
  mocks.ensureUser.mockResolvedValue(PROFILE);
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

describe('an account that the server says is partly deleted', () => {
  beforeEach(() => {
    mocks.ensureUser.mockRejectedValue(new mocks.AccountDeletionUnfinishedError());
  });

  it('stays signed in after a restart, with nothing left to load', async () => {
    await expect(authService.restoreSession(firebaseUser)).resolves.toMatchObject({
      firebaseUser,
      isDeletionUnfinished: true,
      isProfileLoaded: true,
    });

    expect(mocks.signOut).not.toHaveBeenCalled();
  });

  it('is not signed out again by signing in', async () => {
    mocks.signInWithPassword.mockResolvedValue(firebaseUser);

    await expect(
      authService.signInWithEmail('robin@example.com', 'secret'),
    ).resolves.toMatchObject({ isDeletionUnfinished: true });

    expect(mocks.signOut).not.toHaveBeenCalled();
  });

  it('is remembered for a start without a connection', async () => {
    await authService.restoreSession(firebaseUser);
    mocks.ensureUser.mockRejectedValue({ code: 'unavailable' });

    await expect(authService.restoreSession(firebaseUser)).resolves.toMatchObject({
      isDeletionUnfinished: true,
      // The server has not answered, so it is asked again.
      isProfileLoaded: false,
    });
  });
});

describe('an account whose content this device deleted', () => {
  it.each(['contentDeleted', 'loginDeletionSent'])('gets no new profile (%s)', async (record) => {
    mocks.storedValues.set(RECORD_KEY, record);

    await expect(authService.restoreSession(firebaseUser)).resolves.toMatchObject({
      isDeletionUnfinished: true,
    });

    expect(mocks.ensureUser).not.toHaveBeenCalled();
  });
});

describe('an account that is still whole', () => {
  it('opens, and forgets a deletion that never reached the server', async () => {
    mocks.storedValues.set(RECORD_KEY, 'started');

    await expect(authService.restoreSession(firebaseUser)).resolves.toMatchObject({
      isDeletionUnfinished: false,
      isProfileLoaded: true,
      user: { username: 'robin' },
    });

    expect(mocks.storedValues.has(RECORD_KEY)).toBe(false);
  });

  it('opens without a connection too', async () => {
    mocks.ensureUser.mockRejectedValue({ code: 'unavailable' });

    await expect(authService.restoreSession(firebaseUser)).resolves.toMatchObject({
      isDeletionUnfinished: false,
      isProfileLoaded: false,
    });
  });
});

describe('a login that another device deleted', () => {
  beforeEach(() => {
    // The data layer asks before it creates a profile.
    mocks.ensureUser.mockImplementation(({ assertLoginExists }) => assertLoginExists());
    mocks.signOut.mockImplementation(async () => {
      mocks.auth.currentUser = null;
    });
  });

  it('is signed out after a restart', async () => {
    mocks.getIdToken.mockRejectedValue({ code: 'auth/user-token-expired' });

    await expect(authService.restoreSession(firebaseUser)).resolves.toBeNull();

    expect(mocks.getIdToken).toHaveBeenCalledWith(true);
    expect(mocks.signOut).toHaveBeenCalledOnce();
  });

  it('is signed out when loading the profile is tried again', async () => {
    mocks.getIdToken.mockRejectedValue({ code: 'auth/user-token-expired' });

    await expect(authService.loadSession(firebaseUser)).rejects.toThrow();

    expect(mocks.signOut).toHaveBeenCalledOnce();
  });

  it('does not sign out somebody else', async () => {
    mocks.getIdToken.mockImplementation(async () => {
      mocks.auth.currentUser = { uid: 'sam' };
      throw { code: 'auth/user-token-expired' };
    });

    await expect(authService.restoreSession(firebaseUser)).resolves.toBeNull();

    expect(mocks.signOut).not.toHaveBeenCalled();
  });

  it('is not assumed without a connection', async () => {
    mocks.getIdToken.mockRejectedValue({ code: 'auth/network-request-failed' });

    await expect(authService.restoreSession(firebaseUser)).resolves.toMatchObject({
      isProfileLoaded: false,
    });

    expect(mocks.signOut).not.toHaveBeenCalled();
  });
});
