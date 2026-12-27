import type { User as FirebaseUser } from 'firebase/auth';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { confirmIdentity, getIdentityMethods, isLinkedToApple } from './identityConfirmation';

const mocks = vi.hoisted(() => ({
  platform: { OS: 'web' },
  getNativeModule: vi.fn(),
  getFeatureFlags: vi.fn(),
  getOAuthConfig: vi.fn(),
  reauthenticateWithPassword: vi.fn(),
  reauthenticateWithGoogle: vi.fn(),
  reauthenticateWithApple: vi.fn(),
}));

vi.mock('react-native', () => ({
  Platform: mocks.platform,
  TurboModuleRegistry: { get: mocks.getNativeModule },
}));
vi.mock('firebase/auth', () => ({
  EmailAuthProvider: { PROVIDER_ID: 'password' },
  GoogleAuthProvider: { PROVIDER_ID: 'google.com' },
}));
vi.mock('../../config/firebase.config', () => ({
  getFeatureFlags: mocks.getFeatureFlags,
  getOAuthConfig: mocks.getOAuthConfig,
}));
vi.mock('./EmailAuthService', () => ({
  EmailAuthService: { reauthenticate: mocks.reauthenticateWithPassword },
}));
vi.mock('./GoogleAuthService', () => ({
  GoogleAuthService: { reauthenticate: mocks.reauthenticateWithGoogle },
}));
vi.mock('./AppleAuthService', () => ({
  APPLE_PROVIDER_ID: 'apple.com',
  AppleAuthService: { reauthenticate: mocks.reauthenticateWithApple },
}));

const createFirebaseUser = (...providerIds: string[]): FirebaseUser =>
  ({
    uid: 'robin',
    providerData: providerIds.map((providerId) => ({ providerId })),
  }) as FirebaseUser;

const emailUser = createFirebaseUser('password');
const googleUser = createFirebaseUser('google.com');
const appleUser = createFirebaseUser('apple.com');
const googleAndAppleUser = createFirebaseUser('google.com', 'apple.com');

beforeEach(() => {
  mocks.platform.OS = 'web';
  mocks.getNativeModule.mockReturnValue({});
  mocks.getFeatureFlags.mockReturnValue({ enableGoogleLogin: true, enableAppleLogin: true });
  mocks.getOAuthConfig.mockReturnValue({ googleWebClientId: 'web', googleIosClientId: 'ios' });
});

describe('getIdentityMethods', () => {
  it.each(['web', 'ios', 'android'])('asks for the password on %s when there is one', (os) => {
    mocks.platform.OS = os;

    expect(getIdentityMethods(emailUser)).toEqual(['password']);
    expect(getIdentityMethods(createFirebaseUser('google.com', 'password'))).toEqual(['password']);
  });

  it.each([
    { os: 'web', methods: ['google'] },
    { os: 'android', methods: ['google'] },
    { os: 'ios', methods: ['google', 'apple'] },
  ])('offers the linked providers that work on $os', ({ os, methods }) => {
    mocks.platform.OS = os;

    expect(getIdentityMethods(googleAndAppleUser)).toEqual(methods);
  });

  it('offers only what is linked', () => {
    mocks.platform.OS = 'ios';

    expect(getIdentityMethods(googleUser)).toEqual(['google']);
    expect(getIdentityMethods(appleUser)).toEqual(['apple']);
  });

  it.each(['web', 'android'])('has nothing for an Apple account on %s', (os) => {
    mocks.platform.OS = os;

    expect(getIdentityMethods(appleUser)).toEqual([]);
  });

  it('has nothing for a Google account on a phone without the native module', () => {
    mocks.platform.OS = 'android';
    mocks.getNativeModule.mockReturnValue(null);

    expect(getIdentityMethods(googleUser)).toEqual([]);
  });
});

describe('isLinkedToApple', () => {
  it('looks at every linked provider', () => {
    expect(isLinkedToApple(googleAndAppleUser)).toBe(true);
    expect(isLinkedToApple(googleUser)).toBe(false);
  });
});

describe('confirmIdentity', () => {
  it('passes the password on', async () => {
    await expect(
      confirmIdentity(emailUser, { method: 'password', password: 'secret' }),
    ).resolves.toEqual({ userId: 'robin', appleAuthorizationCode: null });

    expect(mocks.reauthenticateWithPassword).toHaveBeenCalledWith(emailUser, 'secret');
  });

  it('has no Apple code after Google', async () => {
    await expect(confirmIdentity(googleUser, { method: 'google' })).resolves.toEqual({
      userId: 'robin',
      appleAuthorizationCode: null,
    });

    expect(mocks.reauthenticateWithGoogle).toHaveBeenCalledWith(googleUser);
  });

  it('returns the code that Apple gave', async () => {
    mocks.reauthenticateWithApple.mockResolvedValue('apple-code');

    await expect(confirmIdentity(appleUser, { method: 'apple' })).resolves.toEqual({
      userId: 'robin',
      appleAuthorizationCode: 'apple-code',
    });
  });

  it('rejects with a SignInError', async () => {
    mocks.reauthenticateWithGoogle.mockRejectedValue({ code: 'auth/user-mismatch' });

    await expect(confirmIdentity(googleUser, { method: 'google' })).rejects.toMatchObject({
      name: 'SignInError',
      code: 'wrongAccount',
    });
  });
});
