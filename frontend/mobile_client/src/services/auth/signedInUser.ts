import { updateProfile, User as FirebaseUser } from 'firebase/auth';
import { ApiClientManager } from '../api/ApiClientManager';
import { assertLoginExists } from './loginExistence';
import { clearPendingProfile, readPendingProfile } from './pendingProfile';
import { AuthProvider, AuthUser, SignedInUser } from './types';

interface LoadedProfile {
  user: SignedInUser;
  /** False while the profile still has the name we made up. */
  isUsernameChosen: boolean;
}

const getAuthProvider = (firebaseUser: FirebaseUser): AuthProvider => {
  const providerIds = firebaseUser.providerData.map(({ providerId }) => providerId);

  if (providerIds.includes('google.com')) {
    return AuthProvider.GOOGLE;
  }

  if (providerIds.includes('apple.com')) {
    return AuthProvider.APPLE;
  }

  return AuthProvider.EMAIL;
};

/** The person as Firebase Auth knows them, without the Firestore profile. */
export const toAuthUser = (firebaseUser: FirebaseUser): AuthUser => ({
  userId: firebaseUser.uid,
  email: firebaseUser.email,
  displayName: firebaseUser.displayName,
  photoURL: firebaseUser.photoURL,
  isVerified: firebaseUser.emailVerified,
  provider: getAuthProvider(firebaseUser),
  firebaseUid: firebaseUser.uid,
});

/**
 * Loads the profile of a Firebase account and creates it first if there is none.
 *
 * This is the only caller of `ensureUser`, which never changes a profile that
 * exists. So the name has to be known before the call.
 */
export const loadSignedInUser = async (firebaseUser: FirebaseUser): Promise<LoadedProfile> => {
  const pendingProfile = await readPendingProfile(firebaseUser.uid);

  if (pendingProfile?.displayName && !firebaseUser.displayName) {
    await updateProfile(firebaseUser, { displayName: pendingProfile.displayName });
  }

  const profile = await ApiClientManager.getInstance().authController.ensureUser({
    uid: firebaseUser.uid,
    email: firebaseUser.email,
    displayName: firebaseUser.displayName,
    photoURL: firebaseUser.photoURL,
    emailVerified: firebaseUser.emailVerified,
    assertLoginExists: () => assertLoginExists(firebaseUser),
  });

  // Profiles from before this step have no value and keep the name they have.
  const isUsernameChosen = profile.isUsernameChosen !== false;

  if (pendingProfile && isUsernameChosen) {
    await clearPendingProfile(firebaseUser.uid);
  }

  return {
    user: {
      ...toAuthUser(firebaseUser),
      displayName: profile.displayName ?? firebaseUser.displayName,
      photoURL: profile.avatarUrl ?? firebaseUser.photoURL,
      username: profile.username,
      bio: profile.bio,
    },
    isUsernameChosen,
  };
};
