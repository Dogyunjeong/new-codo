import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../contexts/AuthContext'
import { useStepActions } from '../../hooks/feed/useStepActions'
import { BottomSheet } from '../common/BottomSheet'
import { feedTestIds } from './feedTestIds'
import { ModalGoneSignal } from './ModalGoneSignal'
import { getPersonName } from './personNames'
import { StepMenuRow } from './StepMenuRow'

interface StepMenuSheetProps {
  step: StepDetails
  isVisible: boolean
  isShareHidden: boolean
  onClose: () => void
  onGone: () => void
  onReportPress: () => void
  onBlockPress: () => void
  onDeletePress: () => void
}

export const StepMenuSheet: React.FC<StepMenuSheetProps> = ({
  step,
  isVisible,
  isShareHidden,
  onClose,
  onGone,
  onReportPress,
  onBlockPress,
  onDeletePress,
}) => {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { toggleStepSaved, shareStep } = useStepActions()
  const isOwnStep = step.author.userId === user?.userId

  const handleSavePress = () => {
    onClose()
    toggleStepSaved(step)
  }

  // iOS can't open the share sheet from a sheet that is closing, so this one closes after it.
  const handleSharePress = async () => {
    await shareStep(step)
    onClose()
  }

  return (
    <BottomSheet
      isVisible={isVisible}
      onClose={onClose}
      title={t('feed.stepMenu.title')}
      testID={feedTestIds.stepMenu.sheet}
    >
      <ModalGoneSignal onModalGone={onGone} />
      {!isOwnStep && (
        <StepMenuRow
          iconName="bookmark"
          isIconFilled={step.isSavedByMe}
          label={t(step.isSavedByMe ? 'feed.stepMenu.removeFromSaved' : 'feed.stepMenu.save')}
          onPress={handleSavePress}
          testID={feedTestIds.stepMenu.saveButton}
        />
      )}
      {!isShareHidden && (
        <StepMenuRow
          iconName="share-nodes"
          label={t('feed.stepMenu.share')}
          onPress={handleSharePress}
          testID={feedTestIds.stepMenu.shareButton}
        />
      )}
      {!isOwnStep && (
        <StepMenuRow
          iconName="flag"
          isIconFilled={false}
          label={t('feed.stepMenu.report')}
          onPress={onReportPress}
          testID={feedTestIds.stepMenu.reportButton}
        />
      )}
      {!isOwnStep && (
        <StepMenuRow
          iconName="ban"
          label={t('feed.stepMenu.block', { name: getPersonName(step.author) })}
          onPress={onBlockPress}
          testID={feedTestIds.stepMenu.blockButton}
        />
      )}
      {isOwnStep && (
        <StepMenuRow
          iconName="trash-can"
          label={t('feed.stepMenu.delete')}
          isDestructive
          onPress={onDeletePress}
          testID={feedTestIds.stepMenu.deleteButton}
        />
      )}
      <StepMenuRow
        iconName="xmark"
        label={t('feed.stepMenu.cancel')}
        onPress={onClose}
        testID={feedTestIds.stepMenu.cancelButton}
      />
    </BottomSheet>
  )
}
