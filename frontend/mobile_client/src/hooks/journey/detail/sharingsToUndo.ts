import AsyncStorage from '@react-native-async-storage/async-storage'

/** One try to show a step to everyone */
export interface StepSharing {
  stepId: string
  sharingId: string
}

const getUserKeyPrefix = (userId: string) => `journey:sharing-to-undo:${userId}:`
const getStorageKey = (userId: string, { stepId, sharingId }: StepSharing) =>
  `${getUserKeyPrefix(userId)}${stepId}:${sharingId}`

const toStepSharing = (userId: string, storageKey: string): StepSharing => {
  const [stepId, sharingId] = storageKey.slice(getUserKeyPrefix(userId).length).split(':')

  return { stepId, sharingId }
}

const getStorageKeysOfUser = async (userId: string): Promise<string[]> => {
  const storageKeys = await AsyncStorage.getAllKeys()

  return storageKeys.filter((storageKey) => storageKey.startsWith(getUserKeyPrefix(userId)))
}

/**
 * Notes on the device that a try to show a step to everyone must be undone, unless it is
 * confirmed. Each try has its own note, because an earlier one can still wait for its undo. The
 * note outlives the app, so closing it halfway leaves no step public by accident.
 */
export const rememberSharingToUndo = (userId: string, sharing: StepSharing): Promise<void> =>
  AsyncStorage.setItem(getStorageKey(userId, sharing), 'true')

/** Never throws: a note that stays undoes only its own try, and a step shared since stays open. */
export const forgetSharingToUndo = async (userId: string, sharing: StepSharing): Promise<void> => {
  try {
    await AsyncStorage.removeItem(getStorageKey(userId, sharing))
  } catch (error) {
    console.error('[SharingsToUndo] Failed to forget the sharing:', error)
  }
}

/** Never throws: a note that cannot be read counts as there, so the step ends up private. */
export const isSharingToUndo = async (userId: string, sharing: StepSharing): Promise<boolean> => {
  try {
    return (await AsyncStorage.getItem(getStorageKey(userId, sharing))) !== null
  } catch (error) {
    console.error('[SharingsToUndo] Failed to read the sharing:', error)
    return true
  }
}

/** Never throws: what cannot be listed now is found at the next start. */
export const getSharingsToUndo = async (userId: string): Promise<StepSharing[]> => {
  try {
    const storageKeys = await getStorageKeysOfUser(userId)

    return storageKeys.map((storageKey) => toStepSharing(userId, storageKey))
  } catch (error) {
    console.error('[SharingsToUndo] Failed to list the sharings:', error)
    return []
  }
}

/** Never throws: it runs while an account is deleted, which must go on. */
export const clearSharingsToUndo = async (userId: string): Promise<void> => {
  try {
    const storageKeys = await getStorageKeysOfUser(userId)
    await Promise.all(storageKeys.map((storageKey) => AsyncStorage.removeItem(storageKey)))
  } catch (error) {
    console.error('[SharingsToUndo] Failed to clear the sharings:', error)
  }
}
