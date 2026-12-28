import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadMyJourneys } from './loadMyJourneys'

const { getOwnJourneys, requireServerConnection } = vi.hoisted(() => ({
  getOwnJourneys: vi.fn(),
  requireServerConnection: vi.fn(),
}))

vi.mock('../../services/ProfileService', () => ({
  ProfileService: { getInstance: () => ({ getOwnJourneys }) },
}))
vi.mock('./requireServerConnection', () => ({ requireServerConnection }))

describe('loadMyJourneys', () => {
  beforeEach(() => {
    getOwnJourneys.mockReset()
    requireServerConnection.mockReset().mockResolvedValue(undefined)
  })

  it('returns the journeys in the order of the service', async () => {
    const journeys = [{ id: 'later step' }, { id: 'earlier step' }, { id: 'no steps' }]
    getOwnJourneys.mockResolvedValue(journeys)

    await expect(loadMyJourneys('sofia')).resolves.toEqual(journeys)
    expect(requireServerConnection).toHaveBeenCalledWith('users', 'sofia')
  })

  it('fails when the server cannot be reached', async () => {
    getOwnJourneys.mockResolvedValue([])
    requireServerConnection.mockRejectedValue(new Error('offline'))

    await expect(loadMyJourneys('sofia')).rejects.toThrow('offline')
  })

  it('fails when the journeys cannot be loaded', async () => {
    getOwnJourneys.mockRejectedValue(new Error('no journeys'))

    await expect(loadMyJourneys('sofia')).rejects.toThrow('no journeys')
  })
})
