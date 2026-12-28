import React from 'react'
import type { StepDetails } from '@base/shared-types'
import { getRelatedStepListItem } from '../feed/step-detail/relatedStepListItems'
import { RelatedStepsSheet } from '../related-steps'

interface Props {
  isOpen: boolean
  relatedSteps: StepDetails[]
  isLoading: boolean
  hasFailed: boolean
  onRetry: () => void
  onStepPress: (stepId: string) => void
  onClose: () => void
}

/** Everyone who related to one step on Home */
export const HomeRelatedStepsSheet: React.FC<Props> = ({
  isOpen,
  relatedSteps,
  ...sheetProps
}) => (
  <RelatedStepsSheet
    {...sheetProps}
    isVisible={isOpen}
    relatedSteps={relatedSteps.map(getRelatedStepListItem)}
  />
)
