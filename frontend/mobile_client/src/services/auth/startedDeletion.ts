import { SecureStorage } from '../storage/SecureStorage';

const STARTED_DELETIONS = ['started', 'contentDeleted', 'loginDeletionSent'] as const;

/**
 * How far deleting this account got on this device:
 * - `started`: some of the content may be gone.
 * - `contentDeleted`: all of it is gone and only the login is left.
 * - `loginDeletionSent`: Firebase was asked to delete the login, but its answer is missing.
 *
 * The server keeps a mark of its own. This one also works without a connection,
 * and in the moment between removing the server's mark and deleting the login.
 */
export type StartedDeletion = (typeof STARTED_DELETIONS)[number];

const getStorageKey = (uid: string): string => `started_deletion_${uid}`;

/** Never throws: a device that can't store it must not stop the deletion. */
export const rememberStartedDeletion = (
  uid: string,
  startedDeletion: StartedDeletion,
): Promise<void> =>
  SecureStorage.setItem(getStorageKey(uid), startedDeletion).catch(() => undefined);

export const readStartedDeletion = async (uid: string): Promise<StartedDeletion | null> => {
  const storedText = await SecureStorage.getItem(getStorageKey(uid));

  return STARTED_DELETIONS.find((startedDeletion) => startedDeletion === storedText) ?? null;
};

export const isContentDeleted = (startedDeletion: StartedDeletion | null): boolean =>
  startedDeletion === 'contentDeleted' || startedDeletion === 'loginDeletionSent';

export const forgetStartedDeletion = (uid: string): Promise<void> =>
  SecureStorage.removeItem(getStorageKey(uid));
