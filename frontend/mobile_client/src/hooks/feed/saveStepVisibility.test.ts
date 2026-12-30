import type { StepDetails, StepExcerpt, StepInspiration, StepStory } from '@base/shared-types'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { saveStepVisibility } from './saveStepVisibility'
import { type StepChange, stepChangeChannel } from './stepChanges'

const { postService, stepPrivacy } = vi.hoisted(() => ({
  postService: { getStep: vi.fn() },
  stepPrivacy: { saveStepPrivate: vi.fn(), waitUntilStepPrivacySettles: vi.fn() },
}))

vi.mock('../../services/PostService', () => ({ PostService: { getInstance: () => postService } }))
vi.mock('../journey/step-privacy/saveStepPrivate', () => stepPrivacy)
vi.mock('../journey/step-privacy/stepPrivacyQueue', () => stepPrivacy)

const quote = { stepId: 'step-0', authorUsername: 'mina' } as StepInspiration

const makeStep = (values: Partial<StepDetails> = {}) =>
  ({ id: 'step-1', isPrivate: false, inspiredBy: null, ...values }) as StepDetails

/** Saves the choice, and returns the step as an open screen shows it afterwards. */
const saveAndShow = async <Step extends StepDetails>(
  step: Step,
  isPrivate: boolean,
): Promise<Step> => {
  const shown = { step }
  const stopListening = stepChangeChannel.subscribe((change: StepChange) => {
    if (change.type === 'updated' && change.stepId === step.id) {
      shown.step = change.applyChange(shown.step)
    }
  })

  try {
    await saveStepVisibility(step, isPrivate)
  } finally {
    stopListening()
  }

  return shown.step
}

beforeEach(() => {
  vi.resetAllMocks()
  stepPrivacy.saveStepPrivate.mockResolvedValue(undefined)
  stepPrivacy.waitUntilStepPrivacySettles.mockResolvedValue(undefined)
})

describe('saveStepVisibility', () => {
  it('saves the choice and shows it on every open screen', async () => {
    const step = { ...makeStep({ inspiredBy: quote }), journeySteps: [] as StepExcerpt[] } as StepStory

    expect(await saveAndShow(step, true)).toEqual({ ...step, isPrivate: true })
    expect(stepPrivacy.saveStepPrivate).toHaveBeenCalledWith('step-1', true)
    expect(postService.getStep).not.toHaveBeenCalled()
  })

  it('shows what the server has after a failed save, but only once nothing is being saved', async () => {
    const settled = Promise.withResolvers<void>()
    stepPrivacy.saveStepPrivate.mockRejectedValue(new Error('offline'))
    stepPrivacy.waitUntilStepPrivacySettles.mockReturnValue(settled.promise)
    postService.getStep.mockResolvedValue(makeStep({ isPrivate: true }))
    const onChange = vi.fn<(change: StepChange) => void>()
    const stopListening = stepChangeChannel.subscribe(onChange)

    await expect(saveStepVisibility(makeStep(), true)).rejects.toThrow('offline')
    expect(postService.getStep).not.toHaveBeenCalled()
    expect(onChange).not.toHaveBeenCalled()

    settled.resolve()
    await vi.waitFor(() => expect(onChange).toHaveBeenCalledOnce())
    stopListening()

    const change = onChange.mock.calls[0][0]
    expect(change.type === 'updated' && change.applyChange(makeStep()).isPrivate).toBe(true)
  })

  it('shows nothing after a failed save when the step can not be looked up either', async () => {
    stepPrivacy.saveStepPrivate.mockRejectedValue(new Error('offline'))
    postService.getStep.mockRejectedValue(new Error('offline'))
    const onChange = vi.fn()
    const stopListening = stepChangeChannel.subscribe(onChange)

    await expect(saveStepVisibility(makeStep(), true)).rejects.toThrow('offline')
    await vi.waitFor(() => expect(postService.getStep).toHaveBeenCalledOnce())
    await new Promise((resolve) => setTimeout(resolve, 0))
    stopListening()

    expect(onChange).not.toHaveBeenCalled()
  })

  it('takes away the quote that opening the step removed', async () => {
    postService.getStep.mockResolvedValue(makeStep({ inspiredBy: null }))
    const step = makeStep({ isPrivate: true, inspiredBy: quote })

    expect(await saveAndShow(step, false)).toEqual({ ...step, isPrivate: false, inspiredBy: null })
  })

  it('keeps a quote that is still there after opening the step', async () => {
    postService.getStep.mockResolvedValue(makeStep({ inspiredBy: quote }))
    const step = makeStep({ isPrivate: true, inspiredBy: quote })

    expect(await saveAndShow(step, false)).toEqual({ ...step, isPrivate: false })
  })

  it('counts as saved when only the quote could not be looked up', async () => {
    postService.getStep.mockRejectedValue(new Error('offline'))
    const step = makeStep({ isPrivate: true, inspiredBy: quote })

    expect(await saveAndShow(step, false)).toEqual({ ...step, isPrivate: false })
  })
})
