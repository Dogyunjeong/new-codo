import { keyValueStore } from './keyValueStore'

const TOKEN_KEY = 'auth_token'
const REFRESH_TOKEN_KEY = 'refresh_token'
const USER_KEY = 'user_data'

export class SecureStorage {
  static clearAuthToken(): Promise<void> {
    return this.removeItem(TOKEN_KEY)
  }

  static clearRefreshToken(): Promise<void> {
    return this.removeItem(REFRESH_TOKEN_KEY)
  }

  /** Firebase keeps the session itself. This removes the tokens and user data that older app versions stored. */
  static async clearAll(): Promise<void> {
    await Promise.all([
      this.clearAuthToken(),
      this.clearRefreshToken(),
      this.removeItem(USER_KEY),
    ])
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
