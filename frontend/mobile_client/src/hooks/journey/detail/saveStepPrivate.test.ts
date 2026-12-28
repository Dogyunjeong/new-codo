import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { saveStepPrivate, waitUntilStepPrivacySettles } from './saveStepPrivate'

const { setStepPrivate } = vi.hoisted(() => ({ setStepPrivate: vi.fn() }))

vi.mock('../../../services/PostService', () => ({
  PostService: { getInstance: () => ({ setStepPrivate }) },
}))

const LONGER_THAN_THE_TIMEOUT_MS = 11_000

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
})
