import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../contexts/AuthContext'
import { useStepActions } from '../../hooks/feed/useStepActions'
import { isStepShareable } from '../cards/isStepShareable'
import { BottomSheet } from '../common/BottomSheet'
import { MenuRow } from '../common/MenuRow'
import { SheetClosedObserver } from '../common/SheetClosedObserver'
import { getPersonName } from '../people/personNames'
import { canChooseStepVisibility } from '../step-visibility/canChooseStepVisibility'
import { feedTestIds } from './feedTestIds'

interface StepMenuSheetProps {
  step: StepDetails
  isVisible: boolean
  onClose: () => void
  onGone: () => void
  onReportPress: () => void
  onBlockPress: () => void
  onVisibilityPress: () => void
  onDeletePress: () => void
}

export const StepMenuSheet: React.FC<StepMenuSheetProps> = ({
  step,
  isVisible,
  onClose,
  onGone,
  onReportPress,
  onBlockPress,
  onVisibilityPress,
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
      <SheetClosedObserver onClosed={onGone} />
      {!isOwnStep && (
        <MenuRow
          iconName="bookmark"
          isIconFilled={step.isSavedByMe}
          label={t(step.isSavedByMe ? 'feed.stepMenu.removeFromSaved' : 'feed.stepMenu.save')}
          onPress={handleSavePress}
          testID={feedTestIds.stepMenu.saveButton}
        />
      )}
      {isStepShareable(step) && (
        <MenuRow
          iconName="share-nodes"
          label={t('feed.stepMenu.share')}
          onPress={handleSharePress}
          testID={feedTestIds.stepMenu.shareButton}
        />
      )}
      {!isOwnStep && (
        <MenuRow
          iconName="flag"
          isIconFilled={false}
          label={t('feed.stepMenu.report')}
          onPress={onReportPress}
          testID={feedTestIds.stepMenu.reportButton}
        />
      )}
      {!isOwnStep && (
        <MenuRow
          iconName="ban"
          label={t('feed.stepMenu.block', { name: getPersonName(step.author) })}
          onPress={onBlockPress}
          testID={feedTestIds.stepMenu.blockButton}
        />
      )}
      {isOwnStep && canChooseStepVisibility(step) && (
        <MenuRow
          iconName="eye"
          label={t('stepVisibility.question')}
          onPress={onVisibilityPress}
          testID={feedTestIds.stepMenu.visibilityButton}
        />
      )}
      {isOwnStep && (
        <MenuRow
          iconName="trash-can"
          label={t('feed.stepMenu.delete')}
          isDestructive
          onPress={onDeletePress}
          testID={feedTestIds.stepMenu.deleteButton}
        />
      )}
      <MenuRow
        iconName="xmark"
        label={t('feed.stepMenu.cancel')}
        onPress={onClose}
        testID={feedTestIds.stepMenu.cancelButton}
      />
    </BottomSheet>
  )
}
