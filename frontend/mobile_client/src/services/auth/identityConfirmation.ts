import { EmailAuthProvider, GoogleAuthProvider, User as FirebaseUser } from 'firebase/auth';
import { APPLE_PROVIDER_ID, AppleAuthService } from './AppleAuthService';
import { EmailAuthService } from './EmailAuthService';
import { GoogleAuthService } from './GoogleAuthService';
import { getAvailableSignInProviders } from './signInProviders';
import { withSignInErrors } from './toSignInError';

export type IdentityProof =
  | { method: 'password'; password: string }
  | { method: 'google' }
  | { method: 'apple' };

export type IdentityMethod = IdentityProof['method'];

export interface ConfirmedIdentity {
  /** Whose identity it is. Only this account may be deleted with it. */
  userId: string;
  /** Only after confirming with Apple. */
  appleAuthorizationCode: string | null;
}

const isLinkedTo = (firebaseUser: FirebaseUser, wantedProviderId: string): boolean =>
  firebaseUser.providerData.some(({ providerId }) => providerId === wantedProviderId);

export const isLinkedToApple = (firebaseUser: FirebaseUser): boolean =>
  isLinkedTo(firebaseUser, APPLE_PROVIDER_ID);

/** How this person can prove here who they are. Empty when none of their logins works on this device. */
export const getIdentityMethods = (firebaseUser: FirebaseUser): IdentityMethod[] => {
  if (isLinkedTo(firebaseUser, EmailAuthProvider.PROVIDER_ID)) {
    return ['password'];
  }

  const { isGoogleAvailable, isAppleAvailable } = getAvailableSignInProviders();
  const methods: IdentityMethod[] = [];

  if (isGoogleAvailable && isLinkedTo(firebaseUser, GoogleAuthProvider.PROVIDER_ID)) {
    methods.push('google');
  }

  if (isAppleAvailable && isLinkedToApple(firebaseUser)) {
    methods.push('apple');
  }

  return methods;
};

/** Signs the person in again. Rejects with a `SignInError`, and then nothing has changed. */
export const confirmIdentity = (
  firebaseUser: FirebaseUser,
  proof: IdentityProof,
): Promise<ConfirmedIdentity> =>
  withSignInErrors(async () => {
    const userId = firebaseUser.uid;

    switch (proof.method) {
      case 'password':
        await EmailAuthService.reauthenticate(firebaseUser, proof.password);
        return { userId, appleAuthorizationCode: null };
      case 'google':
        await GoogleAuthService.reauthenticate(firebaseUser);
        return { userId, appleAuthorizationCode: null };
      case 'apple':
        return {
          userId,
          appleAuthorizationCode: await AppleAuthService.reauthenticate(firebaseUser),
        };
    }
  });
