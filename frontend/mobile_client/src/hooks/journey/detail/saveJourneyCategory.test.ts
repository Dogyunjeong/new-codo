import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { saveJourneyCategory } from './saveJourneyCategory'

const { updateJourney } = vi.hoisted(() => ({ updateJourney: vi.fn() }))

vi.mock('../../../services/ProfileService', () => ({
  ProfileService: { getInstance: () => ({ updateJourney }) },
}))

describe('saveJourneyCategory', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.resetAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('sends nothing but the category, so the other fields and the cover stay', async () => {
    await saveJourneyCategory('fine', 'creativity')

    expect(updateJourney.mock.calls).toEqual([['fine', { category: 'creativity' }]])
  })

  it('reports a refused save', async () => {
    updateJourney.mockRejectedValueOnce(new Error('refused'))

    await expect(saveJourneyCategory('refused', 'creativity')).rejects.toThrow('refused')
  })

  it('fails when the save takes too long', async () => {
    updateJourney.mockReturnValueOnce(new Promise(() => {}))
    const failedSave = expect(saveJourneyCategory('slow', 'creativity')).rejects.toThrow()
    await vi.advanceTimersByTimeAsync(16_000)

    await failedSave
  })
})
