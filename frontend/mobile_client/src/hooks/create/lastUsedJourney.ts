import AsyncStorage from '@react-native-async-storage/async-storage'

const getStorageKey = (userId: string) => `new-step:last-used-journey:${userId}`

/** Null when there is none, or when the phone's storage can't be read. */
export const getLastUsedJourneyId = async (userId: string): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem(getStorageKey(userId))
  } catch {
    return null
  }
}

export const saveLastUsedJourneyId = async (userId: string, journeyId: string): Promise<void> => {
  try {
    await AsyncStorage.setItem(getStorageKey(userId), journeyId)
  } catch {
    // It only preselects a journey next time, so failing to save it must not disturb sharing.
  }
}

/** Never throws: an id that stays behind must not disturb deleting the account. */
export const clearLastUsedJourneyId = async (userId: string): Promise<void> => {
  try {
    await AsyncStorage.removeItem(getStorageKey(userId))
  } catch (error) {
    console.error('[LastUsedJourney] Failed to clear the journey:', error)
  }
}
