import type { UsernameErrorCode } from '@base/shared-api-controllers/firestore'
import type { UserProfile } from '@base/shared-types'
import React, { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useEditProfileForm } from '../../../hooks/profile/useEditProfileForm'
import { useEditProfilePhoto } from '../../../hooks/profile/useEditProfilePhoto'
import { useEditProfileSaving } from '../../../hooks/profile/useEditProfileSaving'
import { useEditProfileUsername } from '../../../hooks/profile/useEditProfileUsername'
import { useGoBackToProfile } from '../../../hooks/profile/useGoBackToProfile'
import { useUnsavedChangesGuard } from '../../../hooks/useUnsavedChangesGuard'
import { BottomSheet } from '../../common/BottomSheet'
import { ConfirmDialog } from '../../common/ConfirmDialog'
import { useToast } from '../../common/Toast'
import { EditProfileFields } from './EditProfileFields'
import { EditProfileHeader } from './EditProfileHeader'
import { PhotoSourceMenu } from './PhotoSourceMenu'

interface EditProfileFormProps {
  profile: UserProfile
}

export const EditProfileForm: React.FC<EditProfileFormProps> = ({ profile }) => {
  const { t } = useTranslation()
  const goBackToProfile = useGoBackToProfile()
  const { showToast } = useToast()
  const [isPhotoSheetVisible, setIsPhotoSheetVisible] = useState(false)
  const isOpenRef = useRef(false)

  const form = useEditProfileForm(profile)
  const { isSaving, saveChanges } = useEditProfileSaving()
  const { usernameProblem, usernameInputRef, showRefusedUsername } = useEditProfileUsername(
    form.changes.username,
    isSaving
  )
  const { pickPhoto } = useEditProfilePhoto((localAvatarUri) =>
    form.changeValues({ localAvatarUri })
  )
  // Closing while it saves needs no question: without a connection saving can take
  // very long, and it goes on after the screen is closed.
  const { isDiscardQuestionVisible, keepEditing, discardChanges } = useUnsavedChangesGuard({
    hasUnsavedChanges: form.hasUnsavedChanges && !isSaving,
  })

  useEffect(() => {
    isOpenRef.current = true

    return () => {
      isOpenRef.current = false
    }
  }, [])

  const closeAfterSaving = () => {
    // Someone who already closed the screen must not be sent back one screen more.
    if (isOpenRef.current) {
      goBackToProfile()
    }
  }

  const reportRefusedUsername = (username: string, problem: UsernameErrorCode) => {
    // Without the screen there is no field to show it at.
    if (!isOpenRef.current) {
      showToast({ message: t(`profile.edit.username.${problem}`), variant: 'error' })
      return
    }

    showRefusedUsername(username, problem)
  }

  const handleSavePress = () => {
    if (!form.hasUnsavedChanges) {
      goBackToProfile()
      return
    }

    saveChanges(form.changes, {
      onUsernameStored: form.acceptStoredUsername,
      onUsernameRefused: reportRefusedUsername,
      onSaved: closeAfterSaving,
    })
  }

  return (
    <>
      <EditProfileHeader
        onSavePress={handleSavePress}
        isSaving={isSaving}
        isSaveDisabled={!form.isValid || usernameProblem !== undefined}
      />
      <EditProfileFields
        profile={profile}
        form={form}
        usernameProblem={usernameProblem}
        usernameInputRef={usernameInputRef}
        isLocked={isSaving}
        onPhotoPress={() => setIsPhotoSheetVisible(true)}
      />
      <BottomSheet
        isVisible={isPhotoSheetVisible}
        onClose={() => setIsPhotoSheetVisible(false)}
        title={t('profile.edit.photo.change')}
      >
        <PhotoSourceMenu
          onCloseSheet={() => setIsPhotoSheetVisible(false)}
          onSourceChosen={pickPhoto}
        />
      </BottomSheet>
      <ConfirmDialog
        isVisible={isDiscardQuestionVisible}
        title={t('profile.edit.discard.title')}
        message={t('profile.edit.discard.message')}
        cancelLabel={t('profile.edit.discard.keepEditing')}
        confirmLabel={t('profile.edit.discard.confirm')}
        isDestructive
        onCancel={keepEditing}
        onConfirm={discardChanges}
      />
    </>
  )
}
