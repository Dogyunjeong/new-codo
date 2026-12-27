import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { StepDetails } from '@base/shared-types'
import { BottomSheet, Button, ConfirmDialog } from '../../common'
import { profileViewTestIds } from './profileViewTestIds'
import { StepMenuItem } from './StepMenuItem'

interface StepMenuSheetProps {
  step: StepDetails
  isVisible: boolean
  isOwnStep: boolean
  isDeleting: boolean
  onSavePress: (step: StepDetails) => void
  onSharePress: (step: StepDetails) => Promise<void>
  onDeleteConfirm: (stepId: string) => Promise<void>
  onClose: () => void
}

export const StepMenuSheet: React.FC<StepMenuSheetProps> = ({
  step,
  isVisible,
  isOwnStep,
  isDeleting,
  onSavePress,
  onSharePress,
  onDeleteConfirm,
  onClose,
}) => {
  const { t } = useTranslation()
  const [isAskingToDelete, setIsAskingToDelete] = useState(false)

  const handleSavePress = () => {
    onSavePress(step)
    onClose()
  }

  // iOS shows the share sheet on top of this one, so this one has to stay until then.
  const handleSharePress = async () => {
    await onSharePress(step)
    onClose()
  }

  const handleDeleteConfirm = async () => {
    await onDeleteConfirm(step.id)
    setIsAskingToDelete(false)
    onClose()
  }

  return (
    <BottomSheet
      isVisible={isVisible}
      onClose={onClose}
      title={t('profile.view.menu.title')}
      testID={profileViewTestIds.menuSheet}
    >
      {!isOwnStep && (
        <StepMenuItem
          iconName="bookmark"
          isIconFilled={step.isSavedByMe}
          label={t(`profile.view.menu.${step.isSavedByMe ? 'removeFromSaved' : 'save'}`)}
          onPress={handleSavePress}
          testID={profileViewTestIds.menuSave}
        />
      )}
      <StepMenuItem
        iconName="share-nodes"
        label={t('profile.view.menu.share')}
        onPress={handleSharePress}
        testID={profileViewTestIds.menuShare}
      />
      {isOwnStep && (
        <StepMenuItem
          iconName="trash-can"
          label={t('profile.view.menu.delete')}
          isDestructive
          onPress={() => setIsAskingToDelete(true)}
          testID={profileViewTestIds.menuDelete}
        />
      )}
      <Button
        title={t('common.actions.cancel')}
        variant="ghost"
        size="large"
        onPress={onClose}
        testID={profileViewTestIds.menuCancel}
      />

      <ConfirmDialog
        isVisible={isAskingToDelete}
        title={t('profile.view.deleteDialog.title')}
        message={t('profile.view.deleteDialog.message')}
        confirmLabel={t('profile.view.deleteDialog.confirm')}
        isDestructive
        isConfirming={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setIsAskingToDelete(false)}
      />
    </BottomSheet>
  )
}
