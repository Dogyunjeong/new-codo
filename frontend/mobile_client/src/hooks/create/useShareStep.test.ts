import { createElement } from 'react'
// @ts-expect-error -- the app does not install the types of react-dom
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { NewStepFormValues } from '../../components/create/newStepTypes'
import { useShareStep } from './useShareStep'

const { postService, modal, showToast, clearNewStepDraft } = vi.hoisted(() => ({
  postService: { createStep: vi.fn() },
  modal: { notifyStepCreated: vi.fn(), hideModal: vi.fn() },
  showToast: vi.fn(),
  clearNewStepDraft: vi.fn(),
}))

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))
vi.mock('../../components/common/Toast', () => ({ useToast: () => ({ showToast }) }))
vi.mock('../../contexts/AddStepModalContext', () => ({ useAddStepModal: () => modal }))
vi.mock('../../services/PostService', () => ({ PostService: { getInstance: () => postService } }))
vi.mock('./lastUsedJourney', () => ({ saveLastUsedJourneyId: vi.fn() }))
vi.mock('./newStepDraftStorage', () => ({ clearNewStepDraft }))
vi.mock('./shareFailure', () => ({
  toShareFailure: () => ({ reason: 'other' }),
  isShareFailureSolved: () => false,
}))

const values: NewStepFormValues = {
  journeyId: 'journey-1',
  content: ' Ran five kilometres. #run ',
  photoUris: [],
  linkUrl: null,
  moment: 'up',
  isMilestone: false,
  inspiration: null,
  isPrivate: false,
  happenedAt: null,
}

/** One opening of the form. Rendered once, as text, so no phone or browser is needed. */
const openForm = (formValues: NewStepFormValues = values): ReturnType<typeof useShareStep> => {
  const opened: ReturnType<typeof useShareStep>[] = []

  const Form = () => {
    opened.push(
      useShareStep({
        userId: 'me',
        stepId: 'step-1',
        journeyId: 'journey-1',
        values: formValues,
      })
    )
    return null
  }

  renderToStaticMarkup(createElement(Form))
  return opened[0]
}

const getSentStepIds = (): string[] =>
  postService.createStep.mock.calls.map(([step]) => step.stepId)

describe('useShareStep', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
  })

  it('keeps one step id when sharing is tried again', async () => {
    postService.createStep.mockRejectedValueOnce(new Error('answer lost')).mockResolvedValueOnce({})
    const form = openForm()

    await form.shareStep()
    expect(clearNewStepDraft).not.toHaveBeenCalled()
    expect(modal.hideModal).not.toHaveBeenCalled()
    expect(modal.notifyStepCreated).not.toHaveBeenCalled()

    await form.shareStep()
    expect(getSentStepIds()).toEqual(['step-1', 'step-1'])
    expect(clearNewStepDraft).toHaveBeenCalledWith('me')
    expect(modal.hideModal).toHaveBeenCalledTimes(1)
    expect(modal.notifyStepCreated).toHaveBeenCalledTimes(1)
    expect(modal.notifyStepCreated).toHaveBeenCalledWith({
      stepId: 'step-1',
      journeyId: 'journey-1',
    })
  })

  it('sends a step once when Share is tapped twice', async () => {
    postService.createStep.mockResolvedValue({})
    const form = openForm()

    await Promise.all([form.shareStep(), form.shareStep()])

    expect(getSentStepIds()).toEqual(['step-1'])
  })

  it('never sends a private step as public, also when it is tried again', async () => {
    postService.createStep.mockRejectedValueOnce(new Error('answer lost')).mockResolvedValueOnce({})
    const form = openForm({ ...values, isPrivate: true })

    await form.shareStep()
    await form.shareStep()

    expect(postService.createStep.mock.calls.map(([step]) => step.isPrivate)).toEqual([true, true])
  })

  it('sends the day it happened, also when it is tried again', async () => {
    postService.createStep.mockRejectedValueOnce(new Error('answer lost')).mockResolvedValueOnce({})
    const happenedAt = new Date(2025, 5, 2, 12)
    const form = openForm({ ...values, happenedAt })

    await form.shareStep()
    await form.shareStep()

    expect(postService.createStep.mock.calls.map(([step]) => step.happenedAt)).toEqual([
      happenedAt,
      happenedAt,
    ])
  })

  it('leaves the day out for a public step of today', async () => {
    postService.createStep.mockResolvedValue({})

    await openForm().shareStep()

    expect(postService.createStep.mock.calls[0][0]).toMatchObject({
      isPrivate: false,
      happenedAt: undefined,
    })
  })
})
