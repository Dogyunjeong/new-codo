import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CreateStepInput } from '../../services/PostService'
import { shareNewStep } from './shareNewStep'

const { createStep, deleteStep } = vi.hoisted(() => ({ createStep: vi.fn(), deleteStep: vi.fn() }))

vi.mock('../../services/PostService', () => ({
  PostService: { getInstance: () => ({ createStep, deleteStep }) },
}))

const TEXT_TIMEOUT_MS = 20_000

const getStep = (stepId: string, changes: Partial<CreateStepInput> = {}) =>
  ({
    stepId,
    journeyId: 'journey-1',
    content: 'Ran five kilometres.',
    localPhotoUris: [],
    isPrivate: false,
    ...changes,
  }) as CreateStepInput

/** The next save hangs until the returned function is called. */
const stallNextSave = (): (() => void) => {
  let letThrough: () => void = () => undefined
  createStep.mockImplementationOnce(
    () =>
      new Promise<void>((resolve) => {
        letThrough = resolve
      })
  )

  return () => letThrough()
}

describe('shareNewStep', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.resetAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    createStep.mockResolvedValue({})
    deleteStep.mockResolvedValue(undefined)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('saves the step and keeps it', async () => {
    await shareNewStep(getStep('fast'))

    expect(createStep).toHaveBeenCalledTimes(1)
    expect(deleteStep).not.toHaveBeenCalled()
  })

  it('passes on why the server refused it', async () => {
    createStep.mockRejectedValueOnce(new Error('refused'))

    await expect(shareNewStep(getStep('refused'))).rejects.toThrow('refused')
    expect(deleteStep).not.toHaveBeenCalled()
  })

  it('fails when the connection stalls, and removes the step when it still gets through', async () => {
    const letSaveThrough = stallNextSave()
    const failed = expect(shareNewStep(getStep('late'))).rejects.toThrow()
    await vi.advanceTimersByTimeAsync(TEXT_TIMEOUT_MS)
    await failed
    expect(deleteStep).not.toHaveBeenCalled()

    letSaveThrough()
    await vi.advanceTimersByTimeAsync(0)

    expect(deleteStep).toHaveBeenCalledWith('late')
  })

  it('removes the late step before the next try saves it as it is now', async () => {
    const letSaveThrough = stallNextSave()
    const failed = expect(shareNewStep(getStep('again'))).rejects.toThrow()
    await vi.advanceTimersByTimeAsync(TEXT_TIMEOUT_MS)
    await failed

    const nextTry = shareNewStep(getStep('again', { isPrivate: true }))
    letSaveThrough()
    await nextTry

    expect(deleteStep).toHaveBeenCalledTimes(1)
    expect(createStep).toHaveBeenLastCalledWith(expect.objectContaining({ isPrivate: true }))
    expect(deleteStep.mock.invocationCallOrder[0]).toBeLessThan(
      createStep.mock.invocationCallOrder[1]
    )
  })

  it('never sends a try whose time ran out while it waited for an earlier one', async () => {
    const letSaveThrough = stallNextSave()
    const firstFailed = expect(shareNewStep(getStep('waiting'))).rejects.toThrow()
    const secondFailed = expect(shareNewStep(getStep('waiting'))).rejects.toThrow()
    await vi.advanceTimersByTimeAsync(TEXT_TIMEOUT_MS)
    await Promise.all([firstFailed, secondFailed])

    letSaveThrough()
    await vi.advanceTimersByTimeAsync(0)

    expect(createStep).toHaveBeenCalledTimes(1)
  })

  it('tries again when a late step could not be removed', async () => {
    deleteStep.mockRejectedValueOnce(new Error('offline'))
    const letSaveThrough = stallNextSave()
    const failed = expect(shareNewStep(getStep('stubborn'))).rejects.toThrow()
    await vi.advanceTimersByTimeAsync(TEXT_TIMEOUT_MS)
    await failed

    letSaveThrough()
    await vi.advanceTimersByTimeAsync(1_000)

    expect(deleteStep).toHaveBeenCalledTimes(2)
  })

  it('gives photos more time', async () => {
    const letSaveThrough = stallNextSave()
    const shared = shareNewStep(getStep('photos', { localPhotoUris: ['file:///one.jpg'] }))
    await vi.advanceTimersByTimeAsync(TEXT_TIMEOUT_MS * 2)

    letSaveThrough()
    await expect(shared).resolves.toBeUndefined()
    expect(deleteStep).not.toHaveBeenCalled()
  })
})
