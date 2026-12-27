import type { User as FirebaseUser } from 'firebase/auth';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GoogleAuthService } from './GoogleAuthService';

const mocks = vi.hoisted(() => ({
  platform: { OS: 'web' },
  reauthenticateWithPopup: vi.fn(),
  reauthenticateWithCredential: vi.fn(),
  googleSignin: {
    configure: vi.fn(),
    hasPlayServices: vi.fn(),
    signIn: vi.fn(),
    signOut: vi.fn(),
  },
}));

vi.mock('react-native', () => ({ Platform: mocks.platform }));
vi.mock('firebase/auth', () => ({
  browserPopupRedirectResolver: 'popup-resolver',
  GoogleAuthProvider: class {
    static credential = (idToken: string) => ({ idToken });
  },
  reauthenticateWithPopup: mocks.reauthenticateWithPopup,
  reauthenticateWithCredential: mocks.reauthenticateWithCredential,
  linkWithCredential: vi.fn(),
  linkWithPopup: vi.fn(),
  signInWithCredential: vi.fn(),
  signInWithPopup: vi.fn(),
  unlink: vi.fn(),
}));
vi.mock('@react-native-google-signin/google-signin', () => ({ GoogleSignin: mocks.googleSignin }));
vi.mock('../../config/firebase.config', () => ({
  getOAuthConfig: () => ({ googleWebClientId: 'web', googleIosClientId: 'ios' }),
}));
vi.mock('../firebase/firebase.init', () => ({ getFirebaseAuth: vi.fn() }));

const firebaseUser = { uid: 'robin' } as FirebaseUser;

beforeEach(() => {
  mocks.platform.OS = 'web';
});

describe('reauthenticate', () => {
  it('opens the popup in a browser', async () => {
    await GoogleAuthService.reauthenticate(firebaseUser);

    expect(mocks.reauthenticateWithPopup).toHaveBeenCalledWith(
      firebaseUser,
      expect.anything(),
      'popup-resolver',
    );
    expect(mocks.googleSignin.signIn).not.toHaveBeenCalled();
  });

  it.each(['ios', 'android'])('asks for the account again on %s', async (os) => {
    mocks.platform.OS = os;
    mocks.googleSignin.signIn.mockResolvedValue({ type: 'success', data: { idToken: 'token' } });

    await GoogleAuthService.reauthenticate(firebaseUser);

    const [signOutOrder] = mocks.googleSignin.signOut.mock.invocationCallOrder;
    const [signInOrder] = mocks.googleSignin.signIn.mock.invocationCallOrder;
    expect(signOutOrder).toBeLessThan(signInOrder);
    expect(mocks.reauthenticateWithCredential).toHaveBeenCalledWith(firebaseUser, {
      idToken: 'token',
    });
    expect(mocks.reauthenticateWithPopup).not.toHaveBeenCalled();
  });

  it('is cancelled when the person closes the dialog on a phone', async () => {
    mocks.platform.OS = 'ios';
    mocks.googleSignin.signIn.mockResolvedValue({ type: 'cancelled', data: null });

    await expect(GoogleAuthService.reauthenticate(firebaseUser)).rejects.toMatchObject({
      code: 'cancelled',
    });
    expect(mocks.reauthenticateWithCredential).not.toHaveBeenCalled();
  });
});
