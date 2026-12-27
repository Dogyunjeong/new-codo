import { FirebaseError } from 'firebase/app'
import { isPermissionDenied } from '../isPermissionDenied'

/** Firestore answers this way to someone who opens another person's private journey. */
export const isJourneyAccessDenied = (error: unknown): boolean =>
  error instanceof FirebaseError && isPermissionDenied(error)
