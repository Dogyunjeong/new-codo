import type { Session } from '../AuthService';
import type { FailedDeletionStep } from './AccountDeletionError';

interface SessionStatus {
  /** The person may use the app. */
  isAuthenticated: boolean;
  isUsernameChoicePending: boolean;
  isDeletionUnfinished: boolean;
}

/** At most one of these is true, and each leads to its own screens. */
export const getSessionStatus = (session: Session | null): SessionStatus => {
  if (!session) {
    return { isAuthenticated: false, isUsernameChoicePending: false, isDeletionUnfinished: false };
  }

  if (session.isDeletionUnfinished) {
    return { isAuthenticated: false, isUsernameChoicePending: false, isDeletionUnfinished: true };
  }

  return {
    isAuthenticated: session.isUsernameChosen,
    isUsernameChoicePending: !session.isUsernameChosen,
    isDeletionUnfinished: false,
  };
};

/** Loading creates a missing profile, which must not happen while the account is being deleted. */
export const shouldLoadProfileAgain = (session: Session, isDeletingAccount: boolean): boolean =>
  !session.isProfileLoaded && !isDeletingAccount;

const isSessionOf = (session: Session | null, userId: string): session is Session =>
  session?.firebaseUser.uid === userId;

/** Leaves the session of anybody else alone: another tab may have switched the account meanwhile. */
export const withoutSessionOf = (session: Session | null, userId: string): Session | null => {
  if (isSessionOf(session, userId)) {
    return null;
  }

  return session;
};

/** Some of the content may be gone, so the app can't be used with this account any more. */
export const withFailedDeletion = (
  session: Session | null,
  userId: string,
  failedStep: FailedDeletionStep,
): Session | null => {
  if (failedStep === 'start' || !isSessionOf(session, userId)) {
    return session;
  }

  return { ...session, isDeletionUnfinished: true };
};
