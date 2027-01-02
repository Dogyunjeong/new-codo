import type { JourneySummary } from '@base/shared-types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { JourneyFormValues } from './journeyFormValues'
import { createJourneySaver } from './journeySaver'

const profileService = vi.hoisted(() => ({
  createJourney: vi.fn(),
  updateJourney: vi.fn(),
  deleteJourney: vi.fn(),
  getJourneySummaries: vi.fn(),
}))

vi.mock('../../../services/ProfileService', () => ({
  ProfileService: { getInstance: () => profileService },
}))

vi.mock('../../../services/AuthService', () => ({
  AuthService: { getInstance: () => ({ getCurrentUser: async () => ({ userId: 'me' }) }) },
}))

const values: JourneyFormValues = {
  title: 'Oil painting',
  description: '',
  category: 'creativity',
  isPrivate: true,
}
const publicValues: JourneyFormValues = { ...values, isPrivate: false }

const connectionLost = () => Object.assign(new Error('offline'), { code: 'unavailable' })
const refused = () => Object.assign(new Error('refused'), { code: 'permission-denied' })

const toSummary = (id: string, title: string, createdAt: Date) =>
  ({ id, title, createdAt }) as JourneySummary

/** Lets the queue run; the time is for the undo that tries again. */
const runQueue = () => vi.advanceTimersByTimeAsync(11_000)

beforeEach(() => {
  vi.useFakeTimers()
  vi.resetAllMocks()
  profileService.createJourney.mockResolvedValue({ id: 'created' })
  profileService.updateJourney.mockResolvedValue({})
  profileService.deleteJourney.mockResolvedValue(true)
  profileService.getJourneySummaries.mockResolvedValue([])
})

afterEach(() => {
  vi.useRealTimers()
})

describe('a new journey', () => {
  it('is created in the chosen community', async () => {
    await createJourneySaver().save({ ...values, community: 'game' })

    expect(profileService.createJourney).toHaveBeenCalledWith(
      expect.objectContaining({ community: 'game' })
    )
  })

  it('is created once, however often it is saved', async () => {
    const saver = createJourneySaver()

    await expect(Promise.all([saver.save(values), saver.save(values)])).resolves.toEqual([
      'created',
      'created',
    ])

    expect(profileService.createJourney).toHaveBeenCalledTimes(1)
  })

  it('is deleted when a late save arrives after the undo was asked for', async () => {
    let finishCreate = (_journey: { id: string }) => {}
    profileService.createJourney.mockReturnValueOnce(
      new Promise((resolve) => {
        finishCreate = resolve
      })
    )
    const saver = createJourneySaver()
    const lateSave = saver.save(values)
    saver.undoSaves()
    await runQueue()
    expect(profileService.deleteJourney).not.toHaveBeenCalled()

    finishCreate({ id: 'late' })
    await lateSave
    await runQueue()

    expect(profileService.deleteJourney.mock.calls).toEqual([['late']])
  })

  it('needs no undo when the server refused it', async () => {
    profileService.createJourney.mockRejectedValueOnce(refused())
    const saver = createJourneySaver()

    await expect(saver.save(values)).rejects.toThrow('refused')
    saver.undoSaves()
    await runQueue()

    expect(profileService.getJourneySummaries).not.toHaveBeenCalled()
    expect(profileService.deleteJourney).not.toHaveBeenCalled()
  })
})

describe('a new journey whose answer got lost', () => {
  const failCreate = async () => {
    profileService.createJourney.mockRejectedValueOnce(connectionLost())
    const saver = createJourneySaver()
    const startedAt = new Date()
    await expect(saver.save(values)).rejects.toThrow('offline')

    return { saver, startedAt }
  }

  it('is found and updated instead of created again', async () => {
    const { saver, startedAt } = await failCreate()
    profileService.getJourneySummaries.mockResolvedValue([
      toSummary('stored', values.title, startedAt),
    ])

    await expect(saver.save(publicValues)).resolves.toBe('stored')

    expect(profileService.createJourney).toHaveBeenCalledTimes(1)
    expect(profileService.updateJourney.mock.calls).toEqual([['stored', { isPrivate: false }]])
  })

  it('is found with its community, which can still be cleared', async () => {
    profileService.createJourney.mockRejectedValueOnce(connectionLost())
    const saver = createJourneySaver()
    const startedAt = new Date()
    await expect(saver.save({ ...values, community: 'game' })).rejects.toThrow('offline')
    profileService.getJourneySummaries.mockResolvedValue([
      toSummary('stored', values.title, startedAt),
    ])

    await expect(saver.save({ ...values, community: null })).resolves.toBe('stored')

    expect(profileService.updateJourney.mock.calls).toEqual([['stored', { community: null }]])
  })

  it('is created when it was not stored', async () => {
    const { saver } = await failCreate()

    await expect(saver.save(values)).resolves.toBe('created')

    expect(profileService.createJourney).toHaveBeenCalledTimes(2)
  })

  it('is not created again while the connection is still lost', async () => {
    const { saver } = await failCreate()
    profileService.getJourneySummaries.mockRejectedValueOnce(connectionLost())

    await expect(saver.save(values)).rejects.toThrow('offline')

    expect(profileService.createJourney).toHaveBeenCalledTimes(1)
  })

  it('is deleted by an undo, once the connection is back', async () => {
    const { saver, startedAt } = await failCreate()
    profileService.getJourneySummaries
      .mockRejectedValueOnce(connectionLost())
      .mockResolvedValue([toSummary('stored', values.title, startedAt)])

    saver.undoSaves()
    await runQueue()

    expect(profileService.deleteJourney.mock.calls).toEqual([['stored']])
  })

  it('is never mistaken for another journey', async () => {
    const { saver, startedAt } = await failCreate()
    const aMinuteLater = new Date(startedAt.getTime() + 60_000)
    const aMinuteEarlier = new Date(startedAt.getTime() - 60_000)
    profileService.getJourneySummaries.mockResolvedValue([
      toSummary('same title, made later', values.title, aMinuteLater),
      toSummary('same title, made earlier', values.title, aMinuteEarlier),
      toSummary('other title', 'Running', startedAt),
    ])

    saver.undoSaves()
    await runQueue()

    expect(profileService.deleteJourney).not.toHaveBeenCalled()
  })
})

describe('an edited journey', () => {
  it('gets its opened values back when a late save is undone', async () => {
    const saver = createJourneySaver({ journeyId: 'undone', values })
    const save = saver.save(publicValues)
    saver.undoSaves()
    await save
    await runQueue()

    expect(profileService.updateJourney.mock.calls).toEqual([
      ['undone', { isPrivate: false }],
      ['undone', { isPrivate: true }],
    ])
  })

  it('leaves the community again when a save is undone', async () => {
    const saver = createJourneySaver({ journeyId: 'joined', values })
    await saver.save({ ...values, community: 'game' })
    saver.undoSaves()
    await runQueue()

    expect(profileService.updateJourney.mock.calls).toEqual([
      ['joined', { community: 'game' }],
      ['joined', { community: null }],
    ])
  })

  it('gets its community back when clearing it is undone', async () => {
    const saver = createJourneySaver({
      journeyId: 'cleared',
      values: { ...values, community: 'game' },
    })
    await saver.save({ ...values, community: null })
    saver.undoSaves()
    await runQueue()

    expect(profileService.updateJourney.mock.calls).toEqual([
      ['cleared', { community: null }],
      ['cleared', { community: 'game' }],
    ])
  })

  it('is written back after a lost connection, because the save may have arrived', async () => {
    profileService.updateJourney.mockRejectedValueOnce(connectionLost())
    const saver = createJourneySaver({ journeyId: 'uncertain', values })
    await expect(saver.save(publicValues)).rejects.toThrow('offline')

    await saver.save(values)

    expect(profileService.updateJourney).toHaveBeenLastCalledWith('uncertain', { isPrivate: true })
  })

  it('is saved by a newer form only after the undo of an older one', async () => {
    const olderSaver = createJourneySaver({ journeyId: 'shared', values })
    const newerSaver = createJourneySaver({ journeyId: 'shared', values })
    const olderSave = olderSaver.save(publicValues)
    olderSaver.undoSaves()
    const newerSave = newerSaver.save({ ...values, title: 'Watercolours' })
    await Promise.all([olderSave, newerSave])

    expect(profileService.updateJourney.mock.calls.map(([, changes]) => changes)).toEqual([
      { isPrivate: false },
      { isPrivate: true },
      { title: 'Watercolours' },
    ])
  })
})
