import type { StepExcerpt, StepOnLine } from '@base/shared-types'
import { withoutDeletedRelatedStep, withoutRelatedPerson } from '../stepOutcomeChanges'

export type StepState =
  | { status: 'loading' }
  | { status: 'ready'; step: StepOnLine }
  | { status: 'error' }
  | { status: 'notFound' }

export type ApplyStepChange = (step: StepOnLine) => StepOnLine

/** What is around the step, which only the server knows. The rest of the step can change on the screen. */
const withSurroundingsOf = (shownStep: StepOnLine, loadedStep: StepOnLine): StepOnLine => ({
  ...shownStep,
  previousStep: loadedStep.previousStep,
  nextStep: loadedStep.nextStep,
  likedBy: loadedStep.likedBy,
  outcome: loadedStep.outcome,
})

export const mergeLoadedState = (
  currentState: StepState,
  loadedState: StepState,
  changesDuringLoad: ApplyStepChange[],
): StepState => {
  // A load that started before the step was deleted must not bring it back.
  if (currentState.status === 'notFound') {
    return currentState
  }

  if (loadedState.status === 'error' && currentState.status === 'ready') {
    return currentState
  }

  if (loadedState.status !== 'ready') {
    return loadedState
  }

  const changedStep = changesDuringLoad.reduce(
    (step, applyChange) => applyChange(step),
    loadedState.step,
  )

  // The shown step already has the changes. The loaded one may have had them too, and a comment
  // must not be counted twice.
  if (currentState.status === 'ready' && changesDuringLoad.length > 0) {
    return { status: 'ready', step: withSurroundingsOf(currentState.step, changedStep) }
  }

  return { status: 'ready', step: changedStep }
}

export const withoutStepOf = (currentState: StepState, blockedUserId: string): StepState => {
  if (currentState.status !== 'ready' || currentState.step.author.userId !== blockedUserId) {
    return currentState
  }

  return { status: 'notFound' }
}

/** Takes a blocked person out of who is with the author and who related to the step. */
export const withoutPersonAroundStep = (step: StepOnLine, userId: string): StepOnLine => ({
  ...step,
  likedBy: step.likedBy.filter((person) => person.userId !== userId),
  outcome: withoutRelatedPerson(step.outcome, userId),
})

/**
 * Shows the change of another step where that step stands around this one. An excerpt holds too little
 * for `applyChange`, so the change is applied to a whole step with the excerpt's own values.
 */
export const withChangedStepAround = (
  step: StepOnLine,
  changedStepId: string,
  applyChange: ApplyStepChange,
): StepOnLine => {
  const changeExcerpt = (excerpt: StepExcerpt | null): StepExcerpt | null => {
    if (excerpt?.stepId !== changedStepId) {
      return excerpt
    }

    const { isPrivate } = applyChange({
      ...step,
      id: excerpt.stepId,
      isPrivate: excerpt.isPrivate,
    })

    return { ...excerpt, isPrivate }
  }

  return {
    ...step,
    previousStep: changeExcerpt(step.previousStep),
    nextStep: changeExcerpt(step.nextStep),
    outcome: { ...step.outcome, latestStep: changeExcerpt(step.outcome.latestStep) },
  }
}

/** Takes a deleted step out of everything shown around the step on the screen. */
export const withoutDeletedStepAround = (step: StepOnLine, deletedStepId: string): StepOnLine => ({
  ...step,
  inspiredBy: step.inspiredBy?.stepId === deletedStepId ? null : step.inspiredBy,
  previousStep: step.previousStep?.stepId === deletedStepId ? null : step.previousStep,
  nextStep: step.nextStep?.stepId === deletedStepId ? null : step.nextStep,
  outcome: withoutDeletedRelatedStep(step.outcome, deletedStepId),
})
