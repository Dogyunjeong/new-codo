import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { saveStepSaved } from './saveStepSaved'

const { setStepSaved } = vi.hoisted(() => ({ setStepSaved: vi.fn() }))

vi.mock('../../../services/PostService', () => ({
  PostService: { getInstance: () => ({ setStepSaved }) },
}))

const LONGER_THAN_THE_TIMEOUT_MS = 11_000

describe('saveStepSaved', () => {
  let isSavedOnServer: boolean

  /** The first write arrives only when the returned function is called. */
  const holdFirstWrite = () => {
    let releaseWrite = () => {}
    const writeReleased = new Promise<void>((resolve) => {
      releaseWrite = resolve
    })
    setStepSaved.mockImplementationOnce(async (_stepId: string, isSaved: boolean) => {
      await writeReleased
      isSavedOnServer = isSaved
    })

    return () => releaseWrite()
  }

  beforeEach(() => {
    vi.useFakeTimers()
    vi.resetAllMocks()
    isSavedOnServer = false
    setStepSaved.mockImplementation(async (_stepId: string, isSaved: boolean) => {
      isSavedOnServer = isSaved
    })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('writes once when all goes well', async () => {
    await saveStepSaved('fine', true)

    expect(setStepSaved.mock.calls).toEqual([['fine', true]])
  })

  it('undoes a save that arrives after the timeout, and not before it', async () => {
    const releaseWrite = holdFirstWrite()
    const failedSave = expect(saveStepSaved('late', true)).rejects.toThrow()
    await vi.advanceTimersByTimeAsync(LONGER_THAN_THE_TIMEOUT_MS)
    await failedSave
    expect(setStepSaved).toHaveBeenCalledTimes(1)

    releaseWrite()
    await vi.advanceTimersByTimeAsync(0)

    expect(setStepSaved.mock.calls).toEqual([
      ['late', true],
      ['late', false],
    ])
    expect(isSavedOnServer).toBe(false)
  })

  it('keeps a second try, also when the first one arrives during it', async () => {
    const releaseWrite = holdFirstWrite()
    const failedSave = expect(saveStepSaved('again', true)).rejects.toThrow()
    await vi.advanceTimersByTimeAsync(LONGER_THAN_THE_TIMEOUT_MS)
    await failedSave

    const secondSave = saveStepSaved('again', true)
    releaseWrite()
    await secondSave

    expect(isSavedOnServer).toBe(true)
  })

  it('reports a refused save', async () => {
    setStepSaved.mockRejectedValueOnce(new Error('refused'))

    await expect(saveStepSaved('refused', true)).rejects.toThrow('refused')
  })
})
