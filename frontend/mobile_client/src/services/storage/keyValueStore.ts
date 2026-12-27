import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

export interface KeyValueStore {
  setItemAsync: (key: string, value: string) => Promise<void>
  getItemAsync: (key: string) => Promise<string | null>
  deleteItemAsync: (key: string) => Promise<void>
}

/** Keeps values in the iOS Keychain or, encrypted, on Android. */
const createDeviceKeyValueStore = (): KeyValueStore => ({
  setItemAsync: (key, value) => SecureStore.setItemAsync(key, value),
  getItemAsync: (key) => SecureStore.getItemAsync(key),
  deleteItemAsync: (key) => SecureStore.deleteItemAsync(key),
})

/** Not encrypted: any script on the page can read these values. */
const createBrowserKeyValueStore = (): KeyValueStore => ({
  setItemAsync: async (key, value) => window.localStorage.setItem(key, value),
  getItemAsync: async (key) => window.localStorage.getItem(key),
  deleteItemAsync: async (key) => window.localStorage.removeItem(key),
})

const createKeyValueStore = (): KeyValueStore => {
  // expo-secure-store has no web version, because browsers offer no keychain.
  // The web build is a preview for development and browser tests.
  if (Platform.OS === 'web') {
    return createBrowserKeyValueStore()
  }

  return createDeviceKeyValueStore()
}

export const keyValueStore = createKeyValueStore()
