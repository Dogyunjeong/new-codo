import React from 'react'
import { useTranslation } from 'react-i18next'
import { BottomSheet } from '../common/BottomSheet'
import type { RelatedStepListItem } from './relatedStepListItem'
import { RelatedStepsList } from './RelatedStepsList'
import { relatedStepsTestIds } from './relatedStepsTestIds'

interface RelatedStepsSheetProps {
  isVisible: boolean
  relatedSteps: RelatedStepListItem[]
  isLoading: boolean
  hasFailed: boolean
  onRetry: () => void
  /** Called after `onClose` */
  onStepPress: (stepId: string) => void
  /** Also called when a step is pressed, or the sheet would cover the step it opens */
  onClose: () => void
}

/** Everyone who related to a step, when they are too many to open one directly. */
export const RelatedStepsSheet: React.FC<RelatedStepsSheetProps> = ({
  isVisible,
  relatedSteps,
  isLoading,
  hasFailed,
  onRetry,
  onStepPress,
  onClose,
}) => {
  const { t } = useTranslation()

  const handleStepPress = (stepId: string) => {
    onClose()
    onStepPress(stepId)
  }

  return (
    <BottomSheet
      testID={relatedStepsTestIds.sheet}
      isVisible={isVisible}
      title={t('relatedSteps.title')}
      onClose={onClose}
    >
      <RelatedStepsList
        relatedSteps={relatedSteps}
        isLoading={isLoading}
        hasFailed={hasFailed}
        onRetry={onRetry}
        onStepPress={handleStepPress}
      />
    </BottomSheet>
  )
}
