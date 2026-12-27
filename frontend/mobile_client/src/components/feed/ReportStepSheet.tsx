import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { BottomSheet } from '../common/BottomSheet'
import { SheetClosedObserver } from '../common/SheetClosedObserver'
import { feedTestIds } from './feedTestIds'
import { ReportStepContent } from './ReportStepContent'

interface ReportStepSheetProps {
  step: StepDetails
  isVisible: boolean
  isReported: boolean
  onClose: () => void
  onGone: () => void
  onReported: () => void
  onBlockPress: () => void
}

/** Asks for a reason, and says thanks in the same sheet once the report is sent. */
export const ReportStepSheet: React.FC<ReportStepSheetProps> = ({
  step,
  isVisible,
  isReported,
  onClose,
  onGone,
  onReported,
  onBlockPress,
}) => {
  const { t } = useTranslation()

  return (
    <BottomSheet
      isVisible={isVisible}
      onClose={onClose}
      title={t(isReported ? 'feed.reportStep.reported.title' : 'feed.reportStep.title')}
      testID={isReported ? feedTestIds.reportStep.reportedSheet : feedTestIds.reportStep.sheet}
    >
      <SheetClosedObserver onClosed={onGone} />
      <ReportStepContent
        step={step}
        isSheetOpen={isVisible}
        isReported={isReported}
        onClose={onClose}
        onReported={onReported}
        onBlockPress={onBlockPress}
      />
    </BottomSheet>
  )
}
