import { SecureStorage } from '../storage/SecureStorage';

/** One entry per account, so a second person on this phone does not overwrite the first. */
const getStorageKey = (uid: string): string => `pending_profile_${uid}`;

/** What the person told us and Firebase does not know when the account is created. */
export interface NewProfileDetails {
  displayName?: string;
  username?: string;
}

/**
 * Marks this account as unfinished on the device until it has a profile with a
 * chosen username, so a start without a connection knows it too.
 *
 * Also keeps the details until the profile has them. A reload or a lost
 * connection between creating the account and the profile would lose them, and
 * Apple gives the name only on the very first sign-in.
 */
export const rememberPendingProfile = async (
  uid: string,
  newProfileDetails: NewProfileDetails,
): Promise<void> => {
  const hasNewDetails = Boolean(newProfileDetails.displayName || newProfileDetails.username);

  // Details from an earlier attempt that failed must not be lost.
  if (!hasNewDetails && (await readPendingProfile(uid))) {
    return;
  }

  await SecureStorage.setItem(getStorageKey(uid), JSON.stringify(newProfileDetails));
};

export const readPendingProfile = async (uid: string): Promise<NewProfileDetails | null> => {
  const storedText = await SecureStorage.getItem(getStorageKey(uid));

  if (!storedText) {
    return null;
  }

  return JSON.parse(storedText);
};

export const clearPendingProfile = (uid: string): Promise<void> =>
  SecureStorage.removeItem(getStorageKey(uid));
