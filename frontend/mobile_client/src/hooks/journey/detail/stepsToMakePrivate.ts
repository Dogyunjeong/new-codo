import AsyncStorage from '@react-native-async-storage/async-storage'

const getUserKeyPrefix = (userId: string) => `journey:step-to-make-private:${userId}:`
const getStorageKey = (userId: string, stepId: string) => `${getUserKeyPrefix(userId)}${stepId}`

const getStorageKeysOfUser = async (userId: string): Promise<string[]> => {
  const storageKeys = await AsyncStorage.getAllKeys()

  return storageKeys.filter((storageKey) => storageKey.startsWith(getUserKeyPrefix(userId)))
}

/**
 * Notes on the device that a step must become private again, unless showing it to everyone is
 * confirmed. The note outlives the app, so closing it halfway leaves no step public by accident.
 */
export const rememberStepToMakePrivate = (userId: string, stepId: string): Promise<void> =>
  AsyncStorage.setItem(getStorageKey(userId, stepId), 'true')

/** Never throws: a note that stays makes the step private later, which is safe. */
export const forgetStepToMakePrivate = async (userId: string, stepId: string): Promise<void> => {
  try {
    await AsyncStorage.removeItem(getStorageKey(userId, stepId))
  } catch (error) {
    console.error('[StepsToMakePrivate] Failed to forget the step:', error)
  }
}

/** Never throws: a note that cannot be read counts as there, so the step ends up private. */
export const isStepToMakePrivate = async (userId: string, stepId: string): Promise<boolean> => {
  try {
    return (await AsyncStorage.getItem(getStorageKey(userId, stepId))) !== null
  } catch (error) {
    console.error('[StepsToMakePrivate] Failed to read the step:', error)
    return true
  }
}

/** Never throws: steps that cannot be listed now are found at the next start. */
export const getStepIdsToMakePrivate = async (userId: string): Promise<string[]> => {
  try {
    const storageKeys = await getStorageKeysOfUser(userId)

    return storageKeys.map((storageKey) => storageKey.slice(getUserKeyPrefix(userId).length))
  } catch (error) {
    console.error('[StepsToMakePrivate] Failed to list the steps:', error)
    return []
  }
}

/** Never throws: it runs while an account is deleted, which must go on. */
export const clearStepsToMakePrivate = async (userId: string): Promise<void> => {
  try {
    const storageKeys = await getStorageKeysOfUser(userId)
    await Promise.all(storageKeys.map((storageKey) => AsyncStorage.removeItem(storageKey)))
  } catch (error) {
    console.error('[StepsToMakePrivate] Failed to clear the steps:', error)
  }
}
