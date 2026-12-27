import AsyncStorage from '@react-native-async-storage/async-storage'
import type { NewStepFormValues } from '../../components/create/newStepTypes'
import { parseNewStepDraft } from './parseNewStepDraft'

export interface LoadedDraft {
  /** Null when there is none, or nothing usable. */
  draft: NewStepFormValues | null
  /** False when the storage failed. A draft may still be there, so it must not be cleared. */
  isStorageRead: boolean
}

export type KeptDraft = 'complete' | 'withoutPhotos'

const getStorageKey = (userId: string) => `new-step:draft:${userId}`

const storeDraft = (userId: string, draft: NewStepFormValues) =>
  AsyncStorage.setItem(getStorageKey(userId), JSON.stringify(draft))

export const loadNewStepDraft = async (userId: string): Promise<LoadedDraft> => {
  try {
    const storedText = await AsyncStorage.getItem(getStorageKey(userId))
    return { draft: storedText ? parseNewStepDraft(storedText) : null, isStorageRead: true }
  } catch (error) {
    console.error('[NewStepDraft] Failed to load the draft:', error)
    return { draft: null, isStorageRead: false }
  }
}

/**
 * Throws when the draft can't be kept at all. In a browser the photos are stored
 * inside the draft and can be larger than its storage; the text matters more.
 */
export const keepNewStepDraft = async (
  userId: string,
  draft: NewStepFormValues
): Promise<KeptDraft> => {
  try {
    await storeDraft(userId, draft)
    return 'complete'
  } catch (error) {
    if (draft.photoUris.length === 0) {
      throw error
    }

    await storeDraft(userId, { ...draft, photoUris: [] })
    return 'withoutPhotos'
  }
}

/** Never throws: a draft that stays behind must not stop the modal from closing. */
export const clearNewStepDraft = async (userId: string): Promise<void> => {
  try {
    await AsyncStorage.removeItem(getStorageKey(userId))
  } catch (error) {
    console.error('[NewStepDraft] Failed to clear the draft:', error)
  }
}
