import { keyValueStore } from './keyValueStore'

/** Firebase keeps the session itself. Older app versions stored these tokens and user data. */
const OLD_SESSION_KEYS = ['auth_token', 'refresh_token', 'user_data']

export class SecureStorage {
  static async clearOldSession(): Promise<void> {
    await Promise.all(OLD_SESSION_KEYS.map((key) => this.removeItem(key)))
  }

  static async setItem(key: string, value: string): Promise<void> {
    try {
      await keyValueStore.setItemAsync(key, value)
    } catch (error) {
      console.error(`Error storing item ${key}:`, error)
      throw error
    }
  }

  static async getItem(key: string): Promise<string | null> {
    try {
      return await keyValueStore.getItemAsync(key)
    } catch (error) {
      console.error(`Error retrieving item ${key}:`, error)
      return null
    }
  }

  static async removeItem(key: string): Promise<void> {
    try {
      await keyValueStore.deleteItemAsync(key)
    } catch (error) {
      console.error(`Error removing item ${key}:`, error)
    }
  }
}
