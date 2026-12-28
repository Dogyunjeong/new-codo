import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  saveStepPrivate,
  undoUnfinishedStepSharing,
  waitUntilStepPrivacySettles,
} from './saveStepPrivate'

const { setStepPrivate, device } = vi.hoisted(() => ({
  setStepPrivate: vi.fn(),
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
  PostService: { getInstance: () => ({ setStepPrivate }) },
}))

const LONGER_THAN_THE_TIMEOUT_MS = 11_000
const TEN_MINUTES_MS = 600_000

const getNoteKey = (stepId: string) => `journey:step-to-make-private:robin:${stepId}`

describe('saveStepPrivate', () => {
  let isPrivateOnServer: boolean

  /** The first write arrives only when the returned function is called. */
  const holdFirstWrite = () => {
    let releaseWrite = () => {}
    const writeReleased = new Promise<void>((resolve) => {
      releaseWrite = resolve
    })
    setStepPrivate.mockImplementationOnce(async (_stepId: string, isPrivate: boolean) => {
      await writeReleased
      isPrivateOnServer = isPrivate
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
    setStepPrivate.mockImplementation(async (_stepId: string, isPrivate: boolean) => {
      isPrivateOnServer = isPrivate
    })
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
    expect(setStepPrivate).toHaveBeenCalledTimes(1)

    releaseWrite()
    await vi.advanceTimersByTimeAsync(0)

    expect(setStepPrivate.mock.calls).toEqual([
      ['late', false],
      ['late', true],
    ])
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
    setStepPrivate.mockRejectedValueOnce(refusal).mockRejectedValueOnce(refusal)

    await expect(saveStepPrivate('retried', false)).rejects.toThrow('refused')
    await vi.advanceTimersByTimeAsync(LONGER_THAN_THE_TIMEOUT_MS)

    expect(setStepPrivate.mock.calls).toEqual([
      ['retried', false],
      ['retried', true],
      ['retried', true],
    ])
    expect(isPrivateOnServer).toBe(true)
  })

  it('settles only once the step is private again', async () => {
    const refusal = new Error('refused')
    setStepPrivate.mockRejectedValueOnce(refusal).mockRejectedValueOnce(refusal)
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
    setStepPrivate.mockImplementationOnce(async () => {
      isPrivateOnServer = false
      throw new Error('offline')
    })
    const offline = vi.fn().mockRejectedValue(new Error('offline'))
    setStepPrivate.mockImplementation(offline)

    await expect(saveStepPrivate('offline', false)).rejects.toThrow('offline')
    await vi.advanceTimersByTimeAsync(TEN_MINUTES_MS)
    expect(offline.mock.calls.length).toBeGreaterThan(10)
    expect(device.values.has(getNoteKey('offline'))).toBe(true)

    setStepPrivate.mockImplementation(async (_stepId: string, isPrivate: boolean) => {
      isPrivateOnServer = isPrivate
    })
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
    await expect(saveStepPrivate('switched', false)).rejects.toThrow('offline')
    await vi.advanceTimersByTimeAsync(0)

    device.signedInUserId = 'sam'
    setStepPrivate.mockClear()
    await vi.advanceTimersByTimeAsync(TEN_MINUTES_MS)

    expect(setStepPrivate).not.toHaveBeenCalled()
    expect(device.values.has(getNoteKey('switched'))).toBe(true)
  })

  it('stops when the server keeps refusing, keeps the note and lets later saves through', async () => {
    const refusal = Object.assign(new Error('refused'), { code: 'permission-denied' })
    setStepPrivate.mockRejectedValue(refusal)
    const saved = saveStepPrivate('step-1', false).catch(() => undefined)
    await vi.advanceTimersByTimeAsync(TEN_MINUTES_MS)
    await saved

    const attemptsUntilStop = setStepPrivate.mock.calls.length
    await vi.advanceTimersByTimeAsync(TEN_MINUTES_MS)

    expect(setStepPrivate.mock.calls.length).toBe(attemptsUntilStop)
    expect(device.values.has(getNoteKey('step-1'))).toBe(true)

    setStepPrivate.mockResolvedValue(undefined)
    await expect(saveStepPrivate('step-1', true)).resolves.toBeUndefined()
  })

  it('lets a save that waits behind the undo succeed once the phone is online again', async () => {
    setStepPrivate.mockRejectedValue(new Error('offline'))
    const failedSave = saveStepPrivate('step-1', false).catch(() => undefined)
    await vi.advanceTimersByTimeAsync(TEN_MINUTES_MS)
    await failedSave

    setStepPrivate.mockResolvedValue(undefined)
    const nextSave = saveStepPrivate('step-1', false)
    await vi.advanceTimersByTimeAsync(9_000)

    await expect(nextSave).resolves.toBeUndefined()
    expect(setStepPrivate).toHaveBeenLastCalledWith('step-1', false)
    expect(device.values.has(getNoteKey('step-1'))).toBe(false)
  })

  it('stops for a step that no longer exists', async () => {
    setStepPrivate.mockRejectedValue(new Error('Step not found'))

    await expect(saveStepPrivate('gone', false)).rejects.toThrow('Step not found')
    await vi.advanceTimersByTimeAsync(TEN_MINUTES_MS)

    expect(setStepPrivate).toHaveBeenCalledTimes(2)
    expect(device.values.size).toBe(0)
  })
})

describe('undoUnfinishedStepSharing', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    setStepPrivate.mockResolvedValue(undefined)
    device.values.clear()
    device.isFull = false
    device.signedInUserId = 'robin'
  })

  it('makes the steps private that were noted before the app was closed', async () => {
    device.values.set(getNoteKey('closed'), 'true')
    device.values.set('journey:step-to-make-private:sam:other', 'true')

    await undoUnfinishedStepSharing('robin')

    expect(setStepPrivate.mock.calls).toEqual([['closed', true]])
    expect([...device.values.keys()]).toEqual(['journey:step-to-make-private:sam:other'])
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

    expect(setStepPrivate.mock.calls).toEqual([['running', false]])
  })
})
