import type { StepDetails } from '@base/shared-types'

export interface StepRowActions {
  onStepPress: (stepId: string) => void
  onJourneyPress: (journeyId: string) => void
  onAuthorPress: (userId: string) => void
  onLinkPress: (step: StepDetails) => void
  onRelatePress: (step: StepDetails) => void
  /** Without it the heart is only a count. */
  onLikePress?: (step: StepDetails) => void
  onSavePress: (step: StepDetails) => void
  onSharePress: (step: StepDetails) => void
  onMorePress: (step: StepDetails) => void
}

export interface StepRowProps {
  step: StepDetails
  actions: StepRowActions
}

/** Nobody can be with themselves, so on an own step the heart only counts the others. */
export const getStepRowActions = (actions: StepRowActions, isOwnStep: boolean): StepRowActions => {
  if (isOwnStep) {
    return { ...actions, onLikePress: undefined }
  }

  return actions
}
