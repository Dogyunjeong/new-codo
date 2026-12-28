import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { saveStepPrivate } from './saveStepPrivate'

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

  it('undoes a save that arrives after the timeout, and not before it', async () => {
    const releaseWrite = holdFirstWrite()
    const failedSave = expect(saveStepPrivate('late', true)).rejects.toThrow()
    await vi.advanceTimersByTimeAsync(LONGER_THAN_THE_TIMEOUT_MS)
    await failedSave
    expect(setStepPrivate).toHaveBeenCalledTimes(1)

    releaseWrite()
    await vi.advanceTimersByTimeAsync(0)

    expect(setStepPrivate.mock.calls).toEqual([
      ['late', true],
      ['late', false],
    ])
    expect(isPrivateOnServer).toBe(false)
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
