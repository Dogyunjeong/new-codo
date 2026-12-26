import * as SecureStore from 'expo-secure-store'

const TOKEN_KEY = 'auth_token'
const REFRESH_TOKEN_KEY = 'refresh_token'
const USER_KEY = 'user_data'

export class SecureStorage {
  // Token Management
  static async setAuthToken(token: string): Promise<void> {
    try {
      await SecureStore.setItemAsync(TOKEN_KEY, token)
    } catch (error) {
      console.error('Error storing auth token:', error)
      throw error
    }
  }

  static async getAuthToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(TOKEN_KEY)
    } catch (error) {
      console.error('Error retrieving auth token:', error)
      return null
    }
  }

  static async removeAuthToken(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(TOKEN_KEY)
    } catch (error) {
      console.error('Error removing auth token:', error)
    }
  }

  // Refresh Token Management
  static async setRefreshToken(token: string): Promise<void> {
    try {
      await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token)
    } catch (error) {
      console.error('Error storing refresh token:', error)
      throw error
    }
  }

  static async getRefreshToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(REFRESH_TOKEN_KEY)
    } catch (error) {
      console.error('Error retrieving refresh token:', error)
      return null
    }
  }

  static async removeRefreshToken(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY)
    } catch (error) {
      console.error('Error removing refresh token:', error)
    }
  }

  // User Data Management
  static async setUserData(userData: any): Promise<void> {
    try {
      await SecureStore.setItemAsync(USER_KEY, JSON.stringify(userData))
    } catch (error) {
      console.error('Error storing user data:', error)
      throw error
    }
  }

  static async getUserData(): Promise<any | null> {
    try {
      const data = await SecureStore.getItemAsync(USER_KEY)
      return data ? JSON.parse(data) : null
    } catch (error) {
      console.error('Error retrieving user data:', error)
      return null
    }
  }

  static async removeUserData(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(USER_KEY)
    } catch (error) {
      console.error('Error removing user data:', error)
    }
  }

  // Clear all auth data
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
      await SecureStore.setItemAsync(key, value)
    } catch (error) {
      console.error(`Error storing item ${key}:`, error)
      throw error
    }
  }

  static async getItem(key: string): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(key)
    } catch (error) {
      console.error(`Error retrieving item ${key}:`, error)
      return null
    }
  }

  static async removeItem(key: string): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(key)
    } catch (error) {
      console.error(`Error removing item ${key}:`, error)
    }
  }
}