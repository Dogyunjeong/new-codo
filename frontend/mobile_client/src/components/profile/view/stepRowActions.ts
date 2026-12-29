import type { StepDetails } from '@base/shared-types'

export interface StepRowActions {
  onStepPress: (stepId: string) => void
  onJourneyPress: (journeyId: string) => void
  onAuthorPress: (userId: string) => void
  onLinkPress: (step: StepDetails) => void
  onRelatePress: (step: StepDetails) => void
  onLikePress: (step: StepDetails) => void
  onSavePress: (step: StepDetails) => void
  onSharePress: (step: StepDetails) => void
  onMorePress: (step: StepDetails) => void
}

export interface StepRowProps {
  step: StepDetails
  actions: StepRowActions
}
