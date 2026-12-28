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

const loadNeighbors = ({
  journeyId,
  happenedAtTime,
}: StepsAroundRequest): Promise<StepNeighbors> => {
  const happenedAt = happenedAtTime === null ? undefined : new Date(happenedAtTime)

  return PostService.getInstance().getOwnStepsAround(journeyId, happenedAt)
}

/**
 * Returns a function that drops the answer, for when the journey or the day has changed or the
 * form is gone. A failure is dropped too: signing out, for one, makes a running request fail.
 */
export const requestStepsAround = (
  request: StepsAroundRequest,
  onAnswer: (answer: StepsAroundAnswer) => void
): (() => void) => {
  let isAnswerNeeded = true

  const answerWith = ({ previousStep, nextStep }: StepNeighbors) => {
    if (isAnswerNeeded) {
      onAnswer({ request, previousStep, nextStep })
    }
  }

  const answerWithoutSteps = (error: unknown) => {
    if (!isAnswerNeeded) {
      return
    }

    console.error('[NewStep] Failed to load the steps around the new one:', error)
    answerWith(NO_STEPS_AROUND)
  }

  void loadNeighbors(request).then(answerWith, answerWithoutSteps)

  return () => {
    isAnswerNeeded = false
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
