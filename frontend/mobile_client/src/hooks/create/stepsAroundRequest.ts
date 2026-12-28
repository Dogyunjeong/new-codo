import type { StepExcerpt, StepNeighbors } from '@base/shared-types'
import { PostService } from '../../services/PostService'

export interface StepsAroundRequest {
  journeyId: string
  /** Null for today */
  happenedAtTime: number | null
}

export interface StepsAroundAnswer extends StepNeighbors {
  request: StepsAroundRequest
}

const NO_STEPS_AROUND: StepNeighbors = { previousStep: null, nextStep: null }

const loadNeighbors = async ({
  journeyId,
  happenedAtTime,
}: StepsAroundRequest): Promise<StepNeighbors> => {
  const happenedAt = happenedAtTime === null ? undefined : new Date(happenedAtTime)

  try {
    return await PostService.getInstance().getOwnStepsAround(journeyId, happenedAt)
  } catch (error) {
    console.error('[NewStep] Failed to load the steps around the new one:', error)
    return NO_STEPS_AROUND
  }
}

/** Returns a function that drops the answer, for when the journey or the day has changed. */
export const requestStepsAround = (
  request: StepsAroundRequest,
  onAnswer: (answer: StepsAroundAnswer) => void
): (() => void) => {
  let isNewestRequest = true

  const load = async () => {
    const { previousStep, nextStep } = await loadNeighbors(request)

    if (isNewestRequest) {
      onAnswer({ request, previousStep, nextStep })
    }
  }

  load()

  return () => {
    isNewestRequest = false
  }
}

/**
 * An answer about another journey or day counts as no answer yet. The new step itself is left
 * out: it is already saved when only the answer of an earlier try was lost.
 */
export const getStepsAround = (
  request: StepsAroundRequest | null,
  answer: StepsAroundAnswer | null,
  newStepId: string
): StepNeighbors => {
  if (!request) {
    return NO_STEPS_AROUND
  }

  const isAnswered =
    answer?.request.journeyId === request.journeyId &&
    answer.request.happenedAtTime === request.happenedAtTime

  if (!isAnswered) {
    return NO_STEPS_AROUND
  }

  const leaveOutNewStep = (step: StepExcerpt | null) => (step?.stepId === newStepId ? null : step)

  return {
    previousStep: leaveOutNewStep(answer.previousStep),
    nextStep: leaveOutNewStep(answer.nextStep),
  }
}
