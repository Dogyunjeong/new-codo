import type { JourneySummary, StepStory } from '@base/shared-types'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadOwnLine } from './loadOwnLine'

const { getOwnLastStep, loadMyJourneys } = vi.hoisted(() => ({
  getOwnLastStep: vi.fn(),
  loadMyJourneys: vi.fn(),
}))

vi.mock('../../services/PostService', () => ({
  PostService: { getInstance: () => ({ getOwnLastStep }) },
}))
vi.mock('../journey/loadMyJourneys', () => ({ loadMyJourneys }))

const lastStep = { id: 'step-1' } as StepStory
const newestJourney = { id: 'journey-2' } as JourneySummary
const olderJourney = { id: 'journey-1' } as JourneySummary

describe('loadOwnLine', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('gives the last step, without asking for the journeys', async () => {
    getOwnLastStep.mockResolvedValue(lastStep)

    expect(await loadOwnLine('me')).toEqual({ type: 'lastStep', lastStep })
    expect(loadMyJourneys).not.toHaveBeenCalled()
  })

  it('gives the newest journey when no journey has a step', async () => {
    getOwnLastStep.mockResolvedValue(null)
    loadMyJourneys.mockResolvedValue([newestJourney, olderJourney])

    expect(await loadOwnLine('me')).toEqual({ type: 'journeyWithoutSteps', journey: newestJourney })
    expect(loadMyJourneys).toHaveBeenCalledWith('me')
  })

  it('tells that there is no journey yet', async () => {
    getOwnLastStep.mockResolvedValue(null)
    loadMyJourneys.mockResolvedValue([])

    expect(await loadOwnLine('me')).toEqual({ type: 'noJourney' })
  })

  it('fails when the journeys cannot be read, instead of taking the person for a new one', async () => {
    getOwnLastStep.mockResolvedValue(null)
    loadMyJourneys.mockRejectedValue(new Error('offline'))

    await expect(loadOwnLine('me')).rejects.toThrow('offline')
  })
})
