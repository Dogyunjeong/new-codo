import { FirebaseError } from 'firebase/app'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadJourneyDetail } from './loadJourneyDetail'

const { getJourneySteps, profileService, requireServerConnection } = vi.hoisted(() => ({
  getJourneySteps: vi.fn(),
  profileService: { getJourneySummary: vi.fn(), getProfile: vi.fn(), getRelationship: vi.fn() },
  requireServerConnection: vi.fn(),
}))

vi.mock('../../../services/PostService', () => ({
  PostService: { getInstance: () => ({ getJourneySteps }) },
}))
vi.mock('../../../services/ProfileService', () => ({
  ProfileService: { getInstance: () => profileService },
}))
vi.mock('../requireServerConnection', () => ({ requireServerConnection }))

const OWNER = { id: 'owner' }

describe('loadJourneyDetail', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    getJourneySteps.mockResolvedValue([{ id: 'first' }, { id: 'second' }])
    profileService.getJourneySummary.mockResolvedValue({
      id: 'journey',
      userId: 'owner',
      isPrivate: false,
    })
    profileService.getProfile.mockResolvedValue(OWNER)
    profileService.getRelationship.mockResolvedValue({ isFollowing: true })
  })

  it('loads the journey with its steps, oldest first', async () => {
    expect(await loadJourneyDetail('journey', 'viewer')).toEqual({
      journey: { id: 'journey', userId: 'owner', isPrivate: false },
      owner: OWNER,
      isFollowingOwner: true,
      steps: [{ id: 'first' }, { id: 'second' }],
    })
    expect(getJourneySteps).toHaveBeenCalledWith('journey')
  })

  it('counts a journey that does not say so as private', async () => {
    profileService.getJourneySummary.mockResolvedValue({ id: 'journey', userId: 'owner' })

    const detail = await loadJourneyDetail('journey', 'owner')

    expect(detail?.journey.isPrivate).toBe(true)
  })

  it('does not ask whether the owner follows themselves', async () => {
    const detail = await loadJourneyDetail('journey', 'owner')

    expect(detail?.isFollowingOwner).toBe(false)
    expect(profileService.getRelationship).not.toHaveBeenCalled()
  })

  it('is null for a deleted journey', async () => {
    profileService.getJourneySummary.mockResolvedValue(null)

    expect(await loadJourneyDetail('journey', 'viewer')).toBeNull()
  })

  it('is null for a private journey of someone else', async () => {
    getJourneySteps.mockRejectedValue(new FirebaseError('permission-denied', 'denied'))

    expect(await loadJourneyDetail('journey', 'viewer')).toBeNull()
  })

  it('reports any other failure', async () => {
    requireServerConnection.mockRejectedValue(new Error('offline'))

    await expect(loadJourneyDetail('journey', 'viewer')).rejects.toThrow('offline')
  })
})
