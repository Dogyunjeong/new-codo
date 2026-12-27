import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { useScreenReaderAnnouncement } from '../../hooks/feed/step-detail/useScreenReaderAnnouncement'
import { BottomSheet } from '../common/BottomSheet'
import { feedTestIds } from './feedTestIds'
import { ModalGoneSignal } from './ModalGoneSignal'
import { ReportReasonsForm } from './ReportReasonsForm'
import { ScreenReaderAnnouncement } from './step-detail/ScreenReaderAnnouncement'
import { StepReportedNotice } from './StepReportedNotice'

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
  const { announcement, announce } = useScreenReaderAnnouncement()

  const handleReported = () => {
    onReported()
    // The sheet is already open, so screen readers don't read its new title by themselves.
    announce(t('feed.reportStep.reported.title'))
  }

  return (
    <BottomSheet
      isVisible={isVisible}
      onClose={onClose}
      title={t(isReported ? 'feed.reportStep.reported.title' : 'feed.reportStep.title')}
      testID={isReported ? feedTestIds.reportStep.reportedSheet : feedTestIds.reportStep.sheet}
    >
      <ModalGoneSignal onModalGone={onGone} />
      <ScreenReaderAnnouncement announcement={announcement} />
      {!isReported && <ReportReasonsForm step={step} onReported={handleReported} onCancel={onClose} />}
      {isReported && (
        <StepReportedNotice author={step.author} onDonePress={onClose} onBlockPress={onBlockPress} />
      )}
    </BottomSheet>
  )
}
