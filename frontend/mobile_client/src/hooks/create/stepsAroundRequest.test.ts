import type { StepExcerpt } from '@base/shared-types'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getStepsAround,
  requestStepsAround,
  StepsAroundAnswer,
  StepsAroundRequest,
} from './stepsAroundRequest'

const { postService } = vi.hoisted(() => ({ postService: { getOwnStepsAround: vi.fn() } }))

vi.mock('../../services/PostService', () => ({ PostService: { getInstance: () => postService } }))

const createStep = (stepId: string): StepExcerpt => ({
  stepId,
  author: { userId: 'me', username: 'me', displayName: 'Me' },
  excerpt: 'Ran five kilometres.',
  hasPhotos: false,
  moment: null,
  isMilestone: false,
  isPrivate: false,
  happenedAt: new Date('2026-12-01T09:00:00Z'),
})

const previousStep = createStep('previous')
const nextStep = createStep('next')
const request: StepsAroundRequest = { journeyId: 'journey-1', happenedAtTime: null }

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
})

describe('requestStepsAround', () => {
  it('asks for the steps around the chosen day', async () => {
    const happenedAt = new Date('2026-12-05T12:00:00Z')
    const dayRequest = { ...request, happenedAtTime: happenedAt.getTime() }
    const onAnswer = vi.fn()
    postService.getOwnStepsAround.mockResolvedValue({ previousStep, nextStep })

    requestStepsAround(dayRequest, onAnswer)

    await vi.waitFor(() =>
      expect(onAnswer).toHaveBeenCalledWith({ request: dayRequest, previousStep, nextStep })
    )
    expect(postService.getOwnStepsAround).toHaveBeenCalledWith('journey-1', happenedAt)
  })

  it('names no day for today', () => {
    postService.getOwnStepsAround.mockResolvedValue({ previousStep, nextStep: null })

    requestStepsAround(request, vi.fn())

    expect(postService.getOwnStepsAround).toHaveBeenCalledWith('journey-1', undefined)
  })

  it('answers with no steps when they fail to load', async () => {
    const onAnswer = vi.fn()
    postService.getOwnStepsAround.mockRejectedValue(new Error('offline'))

    requestStepsAround(request, onAnswer)

    await vi.waitFor(() =>
      expect(onAnswer).toHaveBeenCalledWith({ request, previousStep: null, nextStep: null })
    )
    expect(console.error).toHaveBeenCalledOnce()
  })

  it('stays silent when they fail to load after the answer was dropped', async () => {
    const onAnswer = vi.fn()
    postService.getOwnStepsAround.mockRejectedValue(new Error('signed out'))

    const dropAnswer = requestStepsAround(request, onAnswer)
    dropAnswer()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(onAnswer).not.toHaveBeenCalled()
    expect(console.error).not.toHaveBeenCalled()
  })

  it('drops an answer that comes after the journey or the day has changed', async () => {
    const onAnswer = vi.fn()
    const loading = Promise.resolve({ previousStep, nextStep })
    postService.getOwnStepsAround.mockReturnValue(loading)

    const dropAnswer = requestStepsAround(request, onAnswer)
    dropAnswer()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(onAnswer).not.toHaveBeenCalled()
  })
})

describe('getStepsAround', () => {
  const answer: StepsAroundAnswer = { request, previousStep, nextStep }
  const noSteps = { previousStep: null, nextStep: null }

  it('is empty without a journey', () => {
    expect(getStepsAround(null, answer, 'new')).toEqual(noSteps)
  })

  it('is empty before the first answer', () => {
    expect(getStepsAround(request, null, 'new')).toEqual(noSteps)
  })

  it('returns the steps of the answer', () => {
    expect(getStepsAround(request, answer, 'new')).toEqual({
      previousStep,
      nextStep,
    })
  })

  it.each([
    ['journey', { ...request, journeyId: 'journey-2' }],
    ['day', { ...request, happenedAtTime: 1 }],
  ])('never shows the steps of another %s', (_, otherRequest) => {
    expect(getStepsAround(otherRequest, answer, 'new')).toEqual(noSteps)
  })

  it('leaves out the new step when an earlier try has already saved it', () => {
    expect(getStepsAround(request, answer, 'previous')).toEqual({
      previousStep: null,
      nextStep,
    })
  })
})
