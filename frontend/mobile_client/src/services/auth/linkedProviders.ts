import { EmailAuthProvider, GoogleAuthProvider, User as FirebaseUser } from 'firebase/auth';

export const APPLE_PROVIDER_ID = 'apple.com';

const isLinkedTo = (firebaseUser: FirebaseUser, wantedProviderId: string): boolean =>
  firebaseUser.providerData.some(({ providerId }) => providerId === wantedProviderId);

export const isLinkedToPassword = (firebaseUser: FirebaseUser): boolean =>
  isLinkedTo(firebaseUser, EmailAuthProvider.PROVIDER_ID);

export const isLinkedToGoogle = (firebaseUser: FirebaseUser): boolean =>
  isLinkedTo(firebaseUser, GoogleAuthProvider.PROVIDER_ID);

export const isLinkedToApple = (firebaseUser: FirebaseUser): boolean =>
  isLinkedTo(firebaseUser, APPLE_PROVIDER_ID);
