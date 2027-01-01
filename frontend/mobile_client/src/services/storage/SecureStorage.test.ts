import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SecureStorage } from './SecureStorage'

const { keyValueStore } = vi.hoisted(() => ({
  keyValueStore: { setItemAsync: vi.fn(), getItemAsync: vi.fn(), deleteItemAsync: vi.fn() },
}))

vi.mock('./keyValueStore', () => ({ keyValueStore }))

describe('SecureStorage.clearOldSession', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
  })

  it('removes the tokens and user data of older app versions', async () => {
    await SecureStorage.clearOldSession()

    expect(keyValueStore.deleteItemAsync.mock.calls).toEqual([
      ['auth_token'],
      ['refresh_token'],
      ['user_data'],
    ])
  })

  it('still removes the other entries when one cannot be removed, so signing out never fails', async () => {
    keyValueStore.deleteItemAsync.mockRejectedValueOnce(new Error('keychain locked'))

    await expect(SecureStorage.clearOldSession()).resolves.toBeUndefined()

    expect(keyValueStore.deleteItemAsync).toHaveBeenCalledTimes(3)
  })
})
