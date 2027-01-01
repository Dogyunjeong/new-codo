import { QuotesNotRemovedError } from '@base/shared-api-controllers/firestore'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { saveStepPrivate } from './saveStepPrivate'
import { waitUntilStepPrivacySettles } from './stepPrivacyQueue'
import { undoUnfinishedStepSharing } from './undoUnfinishedStepSharing'

const { setStepPrivate, undoStepSharing, createSharingId, device } = vi.hoisted(() => ({
  setStepPrivate: vi.fn(),
  undoStepSharing: vi.fn(),
  createSharingId: vi.fn(),
  device: {
    values: new Map<string, string>(),
    isFull: false,
    signedInUserId: 'robin' as string | null,
  },
}))

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async (key: string) => device.values.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      if (device.isFull) {
        throw new Error('device is full')
      }

      device.values.set(key, value)
    },
    removeItem: async (key: string) => {
      device.values.delete(key)
    },
    getAllKeys: async () => [...device.values.keys()],
  },
}))

vi.mock('../../profile/signedInUserId', () => ({
  getSignedInUserId: () => device.signedInUserId,
}))

vi.mock('../../../services/PostService', () => ({
  PostService: { getInstance: () => ({ setStepPrivate, undoStepSharing, createSharingId }) },
}))

const LONGER_THAN_THE_TIMEOUT_MS = 11_000
const TEN_MINUTES_MS = 600_000

const getNoteKey = (stepId: string, sharingId = 'sharing-1') =>
  `journey:sharing-to-undo:robin:${stepId}:${sharingId}`

const numberSharings = () => {
  let sharingsCount = 0
  createSharingId.mockImplementation(() => {
    sharingsCount += 1
    return `sharing-${sharingsCount}`
  })
}

describe('saveStepPrivate', () => {
  let isPrivateOnServer: boolean
  let sharingIdOnServer: string | undefined

  const writeToServer = async (_stepId: string, isPrivate: boolean, sharingId?: string) => {
    isPrivateOnServer = isPrivate
    sharingIdOnServer = sharingId
  }

  const undoOnServer = async (_stepId: string, sharingId: string) => {
    if (sharingIdOnServer === sharingId) {
      isPrivateOnServer = true
      sharingIdOnServer = undefined
    }
  }

  /** The first write arrives only when the returned function is called. */
  const holdFirstWrite = () => {
    let releaseWrite = () => {}
    const writeReleased = new Promise<void>((resolve) => {
      releaseWrite = resolve
    })
    setStepPrivate.mockImplementationOnce(async (stepId: string, isPrivate: boolean, sharingId?: string) => {
      await writeReleased
      await writeToServer(stepId, isPrivate, sharingId)
    })

    return () => releaseWrite()
  }

  beforeEach(() => {
    vi.useFakeTimers()
    vi.resetAllMocks()
    device.values.clear()
    device.isFull = false
    device.signedInUserId = 'robin'
    isPrivateOnServer = false
    sharingIdOnServer = undefined
    numberSharings()
    setStepPrivate.mockImplementation(writeToServer)
    undoStepSharing.mockImplementation(undoOnServer)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('writes once when all goes well', async () => {
    await saveStepPrivate('fine', true)

    expect(setStepPrivate.mock.calls).toEqual([['fine', true]])
  })

  it('makes a step private again when showing it arrives after the timeout, and not before it', async () => {
    isPrivateOnServer = true
    const releaseWrite = holdFirstWrite()
    const failedSave = expect(saveStepPrivate('late', false)).rejects.toThrow()
    await vi.advanceTimersByTimeAsync(LONGER_THAN_THE_TIMEOUT_MS)
    await failedSave
    expect(undoStepSharing).not.toHaveBeenCalled()

    releaseWrite()
    await vi.advanceTimersByTimeAsync(0)

    expect(setStepPrivate.mock.calls).toEqual([['late', false, 'sharing-1']])
    expect(undoStepSharing.mock.calls).toEqual([['late', 'sharing-1']])
    expect(isPrivateOnServer).toBe(true)
  })

  it('never makes a step public when making it private arrives late', async () => {
    const releaseWrite = holdFirstWrite()
    const failedSave = expect(saveStepPrivate('late-private', true)).rejects.toThrow()
    await vi.advanceTimersByTimeAsync(LONGER_THAN_THE_TIMEOUT_MS)
    await failedSave

    releaseWrite()
    await vi.advanceTimersByTimeAsync(LONGER_THAN_THE_TIMEOUT_MS)

    expect(setStepPrivate.mock.calls).toEqual([['late-private', true]])
    expect(isPrivateOnServer).toBe(true)
  })

  it('tries again when making the step private again is refused', async () => {
    const refusal = new Error('refused')
    setStepPrivate.mockImplementationOnce(async (stepId: string, isPrivate: boolean, sharingId?: string) => {
      await writeToServer(stepId, isPrivate, sharingId)
      throw refusal
    })
    undoStepSharing.mockRejectedValueOnce(refusal)

    await expect(saveStepPrivate('retried', false)).rejects.toThrow('refused')
    await vi.advanceTimersByTimeAsync(LONGER_THAN_THE_TIMEOUT_MS)

    expect(undoStepSharing.mock.calls).toEqual([
      ['retried', 'sharing-1'],
      ['retried', 'sharing-1'],
    ])
    expect(isPrivateOnServer).toBe(true)
  })

  it('settles only once the step is private again', async () => {
    const refusal = new Error('refused')
    setStepPrivate.mockImplementationOnce(async (stepId: string, isPrivate: boolean, sharingId?: string) => {
      await writeToServer(stepId, isPrivate, sharingId)
      throw refusal
    })
    undoStepSharing.mockRejectedValueOnce(refusal)
    await expect(saveStepPrivate('settling', false)).rejects.toThrow('refused')
    const handleSettled = vi.fn()
    waitUntilStepPrivacySettles('settling').then(handleSettled)

    await vi.advanceTimersByTimeAsync(0)
    expect(handleSettled).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(LONGER_THAN_THE_TIMEOUT_MS)
    expect(handleSettled).toHaveBeenCalledTimes(1)
    expect(isPrivateOnServer).toBe(true)
  })

  it('keeps a second try, also when the first one arrives during it', async () => {
    const releaseWrite = holdFirstWrite()
    const failedSave = expect(saveStepPrivate('again', true)).rejects.toThrow()
    await vi.advanceTimersByTimeAsync(LONGER_THAN_THE_TIMEOUT_MS)
    await failedSave

    const secondSave = saveStepPrivate('again', true)
    releaseWrite()
    await secondSave

    expect(isPrivateOnServer).toBe(true)
  })

  it('reports a refused save', async () => {
    setStepPrivate.mockRejectedValueOnce(new Error('refused'))

    await expect(saveStepPrivate('refused', true)).rejects.toThrow('refused')
  })

  it('leaves no note on the device after a step was shown to everyone', async () => {
    await saveStepPrivate('shown', false)

    expect(isPrivateOnServer).toBe(false)
    expect(device.values.size).toBe(0)
  })

  it('keeps trying to undo a failed sharing through a long time offline', async () => {
    // The write reached the server, only its answer was lost.
    setStepPrivate.mockImplementationOnce(async (stepId: string, isPrivate: boolean, sharingId?: string) => {
      await writeToServer(stepId, isPrivate, sharingId)
      throw new Error('offline')
    })
    undoStepSharing.mockRejectedValue(new Error('offline'))

    await expect(saveStepPrivate('offline', false)).rejects.toThrow('offline')
    await vi.advanceTimersByTimeAsync(TEN_MINUTES_MS)
    expect(undoStepSharing.mock.calls.length).toBeGreaterThan(10)
    expect(device.values.has(getNoteKey('offline'))).toBe(true)

    undoStepSharing.mockImplementation(undoOnServer)
    await vi.advanceTimersByTimeAsync(60_000)

    expect(isPrivateOnServer).toBe(true)
    expect(device.values.size).toBe(0)
  })

  it('never shows a step whose turn came after the author was told it failed', async () => {
    const releaseWrite = holdFirstWrite()
    const firstSave = expect(saveStepPrivate('waiting', true)).rejects.toThrow()
    const secondSave = expect(saveStepPrivate('waiting', false)).rejects.toThrow()
    await vi.advanceTimersByTimeAsync(LONGER_THAN_THE_TIMEOUT_MS)
    await Promise.all([firstSave, secondSave])

    releaseWrite()
    await vi.advanceTimersByTimeAsync(LONGER_THAN_THE_TIMEOUT_MS)

    expect(setStepPrivate.mock.calls).toEqual([['waiting', true]])
    expect(isPrivateOnServer).toBe(true)
  })

  it('does not show a step when the device cannot note it', async () => {
    device.isFull = true

    await expect(saveStepPrivate('full', false)).rejects.toThrow('device is full')
    await vi.advanceTimersByTimeAsync(LONGER_THAN_THE_TIMEOUT_MS)

    expect(setStepPrivate).not.toHaveBeenCalled()
  })

  it('does not show a step when nobody is signed in', async () => {
    device.signedInUserId = null

    await expect(saveStepPrivate('signed-out', false)).rejects.toThrow('Sign in')

    expect(setStepPrivate).not.toHaveBeenCalled()
  })

  it('stops when the author signs out, and keeps the note for their next sign-in', async () => {
    setStepPrivate.mockRejectedValue(new Error('offline'))
    undoStepSharing.mockRejectedValue(new Error('offline'))
    await expect(saveStepPrivate('switched', false)).rejects.toThrow('offline')
    await vi.advanceTimersByTimeAsync(0)

    device.signedInUserId = 'sam'
    undoStepSharing.mockClear()
    await vi.advanceTimersByTimeAsync(TEN_MINUTES_MS)

    expect(undoStepSharing).not.toHaveBeenCalled()
    expect(device.values.has(getNoteKey('switched'))).toBe(true)
  })

  it('stops when the server keeps refusing, keeps the note and lets later saves through', async () => {
    const refusal = Object.assign(new Error('refused'), { code: 'permission-denied' })
    setStepPrivate.mockRejectedValue(refusal)
    undoStepSharing.mockRejectedValue(refusal)
    const saved = saveStepPrivate('step-1', false).catch(() => undefined)
    await vi.advanceTimersByTimeAsync(TEN_MINUTES_MS)
    await saved

    const attemptsUntilStop = undoStepSharing.mock.calls.length
    await vi.advanceTimersByTimeAsync(TEN_MINUTES_MS)

    expect(undoStepSharing.mock.calls.length).toBe(attemptsUntilStop)
    expect(device.values.has(getNoteKey('step-1'))).toBe(true)

    setStepPrivate.mockResolvedValue(undefined)
    await expect(saveStepPrivate('step-1', true)).resolves.toBeUndefined()
  })

  it('lets a save that waits behind the undo succeed once the phone is online again', async () => {
    setStepPrivate.mockRejectedValue(new Error('offline'))
    undoStepSharing.mockRejectedValue(new Error('offline'))
    const failedSave = saveStepPrivate('step-1', false).catch(() => undefined)
    await vi.advanceTimersByTimeAsync(TEN_MINUTES_MS)
    await failedSave

    setStepPrivate.mockResolvedValue(undefined)
    undoStepSharing.mockResolvedValue(undefined)
    const nextSave = saveStepPrivate('step-1', false)
    await vi.advanceTimersByTimeAsync(9_000)

    await expect(nextSave).resolves.toBeUndefined()
    expect(setStepPrivate).toHaveBeenLastCalledWith('step-1', false, 'sharing-2')
    expect(device.values.size).toBe(0)
  })

  it('stops for a step that no longer exists', async () => {
    setStepPrivate.mockRejectedValue(new Error('Step not found'))
    undoStepSharing.mockRejectedValue(new Error('Step not found'))

    await expect(saveStepPrivate('gone', false)).rejects.toThrow('Step not found')
    await vi.advanceTimersByTimeAsync(TEN_MINUTES_MS)

    expect(undoStepSharing).toHaveBeenCalledTimes(1)
    expect(device.values.size).toBe(0)
  })

  it('leaves a step open that was shared from another phone while the undo waited', async () => {
    setStepPrivate.mockRejectedValueOnce(new Error('offline'))
    undoStepSharing.mockRejectedValueOnce(new Error('offline'))
    await expect(saveStepPrivate('two-phones', false)).rejects.toThrow('offline')

    await writeToServer('two-phones', false, 'from another phone')
    await vi.advanceTimersByTimeAsync(LONGER_THAN_THE_TIMEOUT_MS)

    expect(undoStepSharing).toHaveBeenCalledTimes(2)
    expect(isPrivateOnServer).toBe(false)
    expect(device.values.size).toBe(0)
  })

  describe('when a step is private but its quotes could not be removed', () => {
    const failToRemoveQuotes = async () => {
      isPrivateOnServer = true
      throw new QuotesNotRemovedError(new Error('offline'))
    }

    it('counts as saved, and keeps trying to remove them', async () => {
      setStepPrivate.mockImplementationOnce(failToRemoveQuotes)
      undoStepSharing.mockImplementationOnce(failToRemoveQuotes)

      await expect(saveStepPrivate('quoted', true)).resolves.toBeUndefined()
      await vi.advanceTimersByTimeAsync(0)
      expect(device.values.has(getNoteKey('quoted'))).toBe(true)

      await vi.advanceTimersByTimeAsync(LONGER_THAN_THE_TIMEOUT_MS)
      expect(undoStepSharing).toHaveBeenCalledTimes(2)
      expect(device.values.size).toBe(0)
    })

    it('also counts as saved when the device cannot note it', async () => {
      device.isFull = true
      setStepPrivate.mockImplementationOnce(failToRemoveQuotes)

      await expect(saveStepPrivate('quoted-full', true)).resolves.toBeUndefined()
      await vi.advanceTimersByTimeAsync(0)
      expect(undoStepSharing).toHaveBeenCalledTimes(1)
    })
  })
})

describe('undoUnfinishedStepSharing', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    numberSharings()
    setStepPrivate.mockResolvedValue(undefined)
    undoStepSharing.mockResolvedValue(undefined)
    device.values.clear()
    device.isFull = false
    device.signedInUserId = 'robin'
  })

  it('undoes each try that was noted before the app was closed', async () => {
    device.values.set(getNoteKey('closed', 'first'), 'true')
    device.values.set(getNoteKey('closed', 'second'), 'true')
    device.values.set('journey:sharing-to-undo:sam:other:first', 'true')

    await undoUnfinishedStepSharing('robin')

    expect(undoStepSharing.mock.calls).toEqual([
      ['closed', 'first'],
      ['closed', 'second'],
    ])
    expect([...device.values.keys()]).toEqual(['journey:sharing-to-undo:sam:other:first'])
  })

  it('leaves a step alone whose running save succeeds', async () => {
    let finishWrite = () => {}
    setStepPrivate.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finishWrite = resolve
        })
    )
    const save = saveStepPrivate('running', false)
    await vi.waitFor(() => expect(setStepPrivate).toHaveBeenCalledTimes(1))

    const undo = undoUnfinishedStepSharing('robin')
    finishWrite()
    await Promise.all([save, undo])

    expect(undoStepSharing).not.toHaveBeenCalled()
  })
})
