import { Session } from '../AuthService';
import { ProfileService } from '../ProfileService';
import { clearPendingProfile, readPendingProfile } from './pendingProfile';
import { SignInError } from './SignInError';
import { toSignInError, withSignInErrors } from './toSignInError';

// AuthService must not import this file: ProfileService imports AuthService.

/** Asked before an account is made, so a refused username leaves nothing behind. */
export const assertUsernameAvailable = (typedUsername: string): Promise<void> =>
  withSignInErrors(async () => {
    const { status } = await ProfileService.getInstance().checkUsername(typedUsername);

    switch (status) {
      case 'taken':
        throw new SignInError('usernameTaken');
      case 'reserved':
      case 'invalid':
        throw new SignInError('usernameNotAllowed');
      case 'available':
      case 'own':
        return;
    }
  });

/** Saves the username and returns it as it was stored. */
export const saveChosenUsername = (uid: string, typedUsername: string): Promise<string> =>
  withSignInErrors(async () => {
    const username = await ProfileService.getInstance().chooseUsername(typedUsername);
    await clearPendingProfile(uid);

    return username;
  });

export const withChosenUsername = (session: Session, username: string): Session => ({
  ...session,
  user: { ...session.user, username },
  isUsernameChosen: true,
  failedSignUpUsername: null,
});

/**
 * Gives a new profile the username typed at sign-up. Never fails: the account
 * stays, and the person chooses on the username screen instead.
 *
 * The typed name stays on the device until a username is saved. So after a
 * restart this tries it again, and reports it again if it still cannot be saved.
 */
export const applySignUpUsername = async (session: Session): Promise<Session> => {
  if (session.isUsernameChosen) {
    return session;
  }

  const pendingProfile = await readPendingProfile(session.firebaseUser.uid);

  if (!pendingProfile?.username) {
    return session;
  }

  const { username } = pendingProfile;

  // Without a profile there is nothing yet to save the username on.
  if (!session.isProfileLoaded) {
    return { ...session, failedSignUpUsername: { username, code: 'offline' } };
  }

  try {
    return withChosenUsername(session, await saveChosenUsername(session.firebaseUser.uid, username));
  } catch (error) {
    return { ...session, failedSignUpUsername: { username, code: toSignInError(error).code } };
  }
};
