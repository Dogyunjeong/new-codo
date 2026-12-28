import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearAccountFromDevice } from './clearAccountFromDevice'

const mocks = vi.hoisted(() => ({
  drafts: new Map<string, string>(),
  secureValues: new Map<string, string>(),
  removeDraft: vi.fn(),
  removeSecureValue: vi.fn(),
  forgetChosenAccount: vi.fn(),
}))

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    removeItem: mocks.removeDraft,
    getAllKeys: async () => [...mocks.drafts.keys()],
  },
}))
vi.mock('../../services/storage/keyValueStore', () => ({
  keyValueStore: { deleteItemAsync: mocks.removeSecureValue },
}))
vi.mock('../../services/auth/GoogleAuthService', () => ({
  GoogleAuthService: { forgetChosenAccount: mocks.forgetChosenAccount },
}))
vi.mock('expo-local-authentication', () => ({}))
vi.mock('react-native', () => ({ Platform: { OS: 'ios' } }))
vi.mock('../../config/firebase.config', () => ({ getFeatureFlags: vi.fn() }))
vi.mock('../../i18n', () => ({ i18next: { t: vi.fn() } }))
vi.mock('../create/parseNewStepDraft', () => ({ parseNewStepDraft: vi.fn() }))

const fill = (values: Map<string, string>, keys: string[]) => {
  values.clear()
  keys.forEach((key) => values.set(key, 'something'))
}

beforeEach(() => {
  fill(mocks.drafts, [
    'new-step:draft:robin',
    'new-step:last-used-journey:robin',
    'new-step:draft:sam',
    'new-step:last-used-journey:sam',
    'journey:sharing-to-undo:robin:step-1:first',
    'journey:sharing-to-undo:sam:step-2:first',
  ])
  fill(mocks.secureValues, [
    'pending_profile_robin',
    'started_deletion_robin',
    'biometric_enabled',
    'auth_token',
    'refresh_token',
    'user_data',
    'pending_profile_sam',
  ])
  mocks.removeDraft.mockImplementation(async (key: string) => mocks.drafts.delete(key))
  mocks.removeSecureValue.mockImplementation(async (key: string) => mocks.secureValues.delete(key))
})

describe('clearAccountFromDevice', () => {
  it('removes everything of this person and nothing of someone else', async () => {
    await clearAccountFromDevice('robin')

    expect([...mocks.drafts.keys()]).toEqual([
      'new-step:draft:sam',
      'new-step:last-used-journey:sam',
      'journey:sharing-to-undo:sam:step-2:first',
    ])
    expect([...mocks.secureValues.keys()]).toEqual(['pending_profile_sam'])
    expect(mocks.forgetChosenAccount).toHaveBeenCalledOnce()
  })

  it('does not fail when the storage does', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    mocks.removeDraft.mockRejectedValue(new Error('storage failed'))
    mocks.removeSecureValue.mockRejectedValue(new Error('storage failed'))

    await expect(clearAccountFromDevice('robin')).resolves.toBeUndefined()
  })
})
