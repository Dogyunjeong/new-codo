import type { JourneySummary } from '@base/shared-types'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadMyJourneys } from './loadMyJourneys'

const { getJourneySummaries, requireServerConnection } = vi.hoisted(() => ({
  getJourneySummaries: vi.fn(),
  requireServerConnection: vi.fn(),
}))

vi.mock('../../services/ProfileService', () => ({
  ProfileService: { getInstance: () => ({ getJourneySummaries }) },
}))
vi.mock('./requireServerConnection', () => ({ requireServerConnection }))

const buildJourney = (id: string, createdAt: string, lastStepAt: string | null): JourneySummary => ({
  id,
  userId: 'sofia',
  title: id,
  description: '',
  category: 'health',
  stepsCount: lastStepAt ? 1 : 0,
  lastStepAt: lastStepAt ? new Date(lastStepAt) : null,
  isPrivate: false,
  activity: 'ongoing',
  createdAt: new Date(createdAt),
})

describe('loadMyJourneys', () => {
  beforeEach(() => {
    getJourneySummaries.mockReset()
    requireServerConnection.mockReset().mockResolvedValue(undefined)
  })

  it('puts the newest step first, then the journeys without steps, newest first', async () => {
    getJourneySummaries.mockResolvedValue([
      buildJourney('empty old', '2026-01-01', null),
      buildJourney('earlier step', '2026-03-01', '2026-04-01'),
      buildJourney('empty new', '2026-02-01', null),
      buildJourney('later step', '2025-01-01', '2026-05-01'),
    ])

    const journeys = await loadMyJourneys('sofia')

    expect(getJourneySummaries).toHaveBeenCalledWith('sofia')
    expect(journeys.map(({ id }) => id)).toEqual([
      'later step',
      'earlier step',
      'empty new',
      'empty old',
    ])
  })

  it('fails when the server cannot be reached', async () => {
    getJourneySummaries.mockResolvedValue([])
    requireServerConnection.mockRejectedValue(new Error('offline'))

    await expect(loadMyJourneys('sofia')).rejects.toThrow('offline')
  })
})
