import { SecureStorage } from '../storage/SecureStorage';

/**
 * How far deleting this account got on this device:
 * - `started`: some of the content may be gone.
 * - `contentDeleted`: all of it is gone and only the login is left.
 *
 * The server keeps a mark of its own. This one also works without a connection,
 * and in the moment between removing the server's mark and deleting the login.
 */
export type StartedDeletion = 'started' | 'contentDeleted';

const getStorageKey = (uid: string): string => `started_deletion_${uid}`;

/** Never throws: a device that can't store it must not stop the deletion. */
export const rememberStartedDeletion = (
  uid: string,
  startedDeletion: StartedDeletion,
): Promise<void> =>
  SecureStorage.setItem(getStorageKey(uid), startedDeletion).catch(() => undefined);

export const readStartedDeletion = async (uid: string): Promise<StartedDeletion | null> => {
  const storedText = await SecureStorage.getItem(getStorageKey(uid));

  if (storedText === 'started' || storedText === 'contentDeleted') {
    return storedText;
  }

  return null;
};

export const forgetStartedDeletion = (uid: string): Promise<void> =>
  SecureStorage.removeItem(getStorageKey(uid));
