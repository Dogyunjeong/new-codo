import type { UserProfile } from '@base/shared-types'
import React, { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { MAX_NAME_LENGTH } from '../../../hooks/profile/editProfileValues'
import { useEditProfileDiscard } from '../../../hooks/profile/useEditProfileDiscard'
import { useEditProfileForm } from '../../../hooks/profile/useEditProfileForm'
import { useEditProfilePhoto } from '../../../hooks/profile/useEditProfilePhoto'
import { useEditProfileSaving } from '../../../hooks/profile/useEditProfileSaving'
import { useGoBackToProfile } from '../../../hooks/profile/useGoBackToProfile'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { BottomSheet } from '../../common/BottomSheet'
import { ConfirmDialog } from '../../common/ConfirmDialog'
import { TextField } from '../../common/TextField'
import { EditProfileBio } from './EditProfileBio'
import { EditProfileHeader } from './EditProfileHeader'
import { EditProfilePhoto } from './EditProfilePhoto'
import { EditProfileTags } from './EditProfileTags'
import { editProfileTestIds } from './editProfileTestIds'
import { PhotoSourceMenu } from './PhotoSourceMenu'

interface EditProfileFormProps {
  profile: UserProfile
}

export const EditProfileForm: React.FC<EditProfileFormProps> = ({ profile }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const goBackToProfile = useGoBackToProfile()
  const [isPhotoSheetVisible, setIsPhotoSheetVisible] = useState(false)
  const isOpenRef = useRef(false)

  const form = useEditProfileForm(profile)
  const { values, changeValues } = form
  const { isSaving, saveProfile } = useEditProfileSaving()
  const { pickPhoto } = useEditProfilePhoto((localAvatarUri) => changeValues({ localAvatarUri }))
  // Closing while it saves needs no question: without a connection saving can take
  // very long, and it goes on after the screen is closed.
  const { isAskingToDiscard, keepEditing, discardChanges } = useEditProfileDiscard(
    form.hasUnsavedChanges && !isSaving
  )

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

  const handleSavePress = () => {
    if (!form.hasUnsavedChanges) {
      goBackToProfile()
      return
    }

    saveProfile(values, closeAfterSaving)
  }

  return (
    <>
      <EditProfileHeader
        onSavePress={handleSavePress}
        isSaving={isSaving}
        isSaveDisabled={!form.isValid}
      />
      {/* iOS moves the content itself, see automaticallyAdjustKeyboardInsets. */}
      <KeyboardAvoidingView
        behavior="padding"
        enabled={Platform.OS === 'android'}
        style={styles.keyboardArea}
      >
        <ScrollView
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
        >
          <EditProfilePhoto
            photoUri={values.localAvatarUri ?? profile.avatarUrl}
            name={profile.displayName}
            isLocked={isSaving}
            onPress={() => setIsPhotoSheetVisible(true)}
          />
          <View style={styles.fields}>
            <TextField
              testID={editProfileTestIds.nameInput}
              label={t('profile.edit.name.label')}
              value={values.displayName}
              onChangeText={(displayName) => changeValues({ displayName })}
              errorMessage={form.isNameMissing ? t('profile.edit.name.missing') : undefined}
              maxLength={MAX_NAME_LENGTH}
              autoComplete="name"
              textContentType="name"
              autoCapitalize="words"
              editable={!isSaving}
            />
            <TextField
              testID={editProfileTestIds.usernameInput}
              label={t('profile.edit.username.label')}
              value={profile.username}
              helperText={t('profile.edit.username.readOnly')}
              editable={false}
            />
            <EditProfileBio
              bio={values.bio}
              excessLength={form.bioExcessLength}
              isLocked={isSaving}
              onChangeBio={(bio) => changeValues({ bio })}
            />
            <EditProfileTags
              interests={values.interests}
              interestDraft={values.interestDraft}
              isLocked={isSaving}
              onChangeInterestDraft={(interestDraft) => changeValues({ interestDraft })}
              onAddInterest={form.addInterestDraft}
              onRemoveInterest={form.removeInterest}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
        isVisible={isAskingToDiscard}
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

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    keyboardArea: {
      flex: 1,
    },
    content: {
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.xxl,
    },
    fields: {
      gap: theme.spacing.xl,
    },
  })
