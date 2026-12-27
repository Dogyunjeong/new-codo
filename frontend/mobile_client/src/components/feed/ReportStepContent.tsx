import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { useScreenReaderAnnouncement } from '../../hooks/feed/step-detail/useScreenReaderAnnouncement'
import { ReportReasonsForm } from './ReportReasonsForm'
import { ScreenReaderAnnouncement } from './step-detail/ScreenReaderAnnouncement'
import { StepReportedNotice } from './StepReportedNotice'

interface ReportStepContentProps {
  step: StepDetails
  isSheetOpen: boolean
  isReported: boolean
  onClose: () => void
  onReported: () => void
  onBlockPress: () => void
}

/**
 * The form, and then the thanks. Render it inside the sheet, which drops it on
 * closing: the next report must not start with the announcement of this one.
 */
export const ReportStepContent: React.FC<ReportStepContentProps> = ({
  step,
  isSheetOpen,
  isReported,
  onClose,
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
    <>
      <ScreenReaderAnnouncement announcement={announcement} />
      {!isReported && (
        <ReportReasonsForm
          step={step}
          isSheetOpen={isSheetOpen}
          onReported={handleReported}
          onCancel={onClose}
        />
      )}
      {isReported && (
        <StepReportedNotice author={step.author} onDonePress={onClose} onBlockPress={onBlockPress} />
      )}
    </>
  )
}
