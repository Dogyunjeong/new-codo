import React from 'react'
import { useTranslation } from 'react-i18next'
import { useGoBackToProfile } from '../../../hooks/profile/useGoBackToProfile'
import { Button } from '../../common/Button'
import { ScreenHeader } from '../../common/ScreenHeader'
import { editProfileTestIds } from './editProfileTestIds'

interface EditProfileHeaderProps {
  /** Left out while there is nothing to save yet */
  onSavePress?: () => void
  isSaving?: boolean
  isSaveDisabled?: boolean
}

export const EditProfileHeader: React.FC<EditProfileHeaderProps> = ({
  onSavePress,
  isSaving = false,
  isSaveDisabled = false,
}) => {
  const { t } = useTranslation()
  const goBackToProfile = useGoBackToProfile()

  return (
    <ScreenHeader
      testID={editProfileTestIds.screen}
      title={t('profile.edit.title')}
      onClosePress={goBackToProfile}
      rightContent={
        onSavePress && (
          <Button
            testID={editProfileTestIds.saveButton}
            title={isSaving ? t('profile.edit.saving') : t('profile.edit.save')}
            variant="ghost"
            disabled={isSaveDisabled || isSaving}
            onPress={onSavePress}
            // A disabled button is grey, which looks like a box around this plain word.
            style={{ paddingHorizontal: 0, backgroundColor: 'transparent' }}
          />
        )
      }
    />
  )
}
