import { FirebaseError } from 'firebase/app'

/** Firestore answers this way to someone who opens another person's private journey. */
export const isPermissionDenied = (error: unknown): boolean =>
  error instanceof FirebaseError && error.code === 'permission-denied'
