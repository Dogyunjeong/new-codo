import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { journeyChangeChannel } from './journeyChanges'
import { ProfileService } from './ProfileService'

const { updateJourney, deleteJourney } = vi.hoisted(() => ({
  updateJourney: vi.fn(),
  deleteJourney: vi.fn(),
}))

vi.mock('./api/ApiClientManager', () => ({
  ApiClientManager: {
    getInstance: () => ({ profileController: { updateJourney, deleteJourney } }),
  },
}))

describe('changes to an own journey', () => {
  const onJourneyChange = vi.fn()
  let stopListening = () => {}

  beforeEach(() => {
    vi.resetAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    stopListening = journeyChangeChannel.subscribe(onJourneyChange)
  })

  afterEach(() => stopListening())

  it('are told to open screens once they are saved', async () => {
    updateJourney.mockResolvedValue({ journey: { id: 'runs' } })
    deleteJourney.mockResolvedValue(undefined)

    await ProfileService.getInstance().updateJourney('runs', { title: 'Longer runs' })
    await ProfileService.getInstance().deleteJourney('walks')

    expect(onJourneyChange.mock.calls).toEqual([['runs'], ['walks']])
  })

  it('are not told when saving failed', async () => {
    updateJourney.mockRejectedValue(new Error('offline'))
    deleteJourney.mockRejectedValue(new Error('offline'))

    await expect(ProfileService.getInstance().updateJourney('runs', {})).rejects.toThrow('offline')
    await expect(ProfileService.getInstance().deleteJourney('runs')).resolves.toBe(false)

    expect(onJourneyChange).not.toHaveBeenCalled()
  })
})
