import { keyValueStore } from './keyValueStore'

const TOKEN_KEY = 'auth_token'
const REFRESH_TOKEN_KEY = 'refresh_token'
const USER_KEY = 'user_data'

export class SecureStorage {
  static async removeAuthToken(): Promise<void> {
    try {
      await keyValueStore.deleteItemAsync(TOKEN_KEY)
    } catch (error) {
      console.error('Error removing auth token:', error)
    }
  }

  static async removeRefreshToken(): Promise<void> {
    try {
      await keyValueStore.deleteItemAsync(REFRESH_TOKEN_KEY)
    } catch (error) {
      console.error('Error removing refresh token:', error)
    }
  }

  static async removeUserData(): Promise<void> {
    try {
      await keyValueStore.deleteItemAsync(USER_KEY)
    } catch (error) {
      console.error('Error removing user data:', error)
    }
  }

  /** Firebase keeps the session itself. This removes the tokens and user data that older app versions stored. */
  static async clearAll(): Promise<void> {
    try {
      await Promise.all([
        this.removeAuthToken(),
        this.removeRefreshToken(),
        this.removeUserData(),
      ])
    } catch (error) {
      console.error('Error clearing all data:', error)
    }
  }

  // Alias methods for compatibility
  static async clearAuthToken(): Promise<void> {
    return this.removeAuthToken()
  }

  static async clearRefreshToken(): Promise<void> {
    return this.removeRefreshToken()
  }

  // Generic item methods for custom keys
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
