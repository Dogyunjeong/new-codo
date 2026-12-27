import type { UsernameErrorCode } from '@base/shared-api-controllers/firestore'
import type { UserProfile } from '@base/shared-types'
import React, { Ref } from 'react'
import { useTranslation } from 'react-i18next'
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native'
import { Theme } from '../../../constants/theme'
import { MAX_NAME_LENGTH } from '../../../hooks/profile/editProfileValues'
import { useEditProfileForm } from '../../../hooks/profile/useEditProfileForm'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { TextField } from '../../common/TextField'
import { EditProfileBio } from './EditProfileBio'
import { EditProfilePhoto } from './EditProfilePhoto'
import { EditProfileTags } from './EditProfileTags'
import { editProfileTestIds } from './editProfileTestIds'
import { EditProfileUsername } from './EditProfileUsername'

interface EditProfileFieldsProps {
  profile: UserProfile
  form: ReturnType<typeof useEditProfileForm>
  /** Why the typed username can't be saved, as far as it is known */
  usernameProblem: UsernameErrorCode | undefined
  usernameInputRef: Ref<TextInput>
  isLocked: boolean
  onPhotoPress: () => void
}

/** The part of Edit Profile that scrolls: the photo and everything that can be typed. */
export const EditProfileFields: React.FC<EditProfileFieldsProps> = ({
  profile,
  form,
  usernameProblem,
  usernameInputRef,
  isLocked,
  onPhotoPress,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const { values, changeValues } = form

  return (
    // iOS moves the content itself, see automaticallyAdjustKeyboardInsets.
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
          isLocked={isLocked}
          onPress={onPhotoPress}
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
            editable={!isLocked}
          />
          <EditProfileUsername
            username={values.username}
            problem={usernameProblem}
            isLocked={isLocked}
            inputRef={usernameInputRef}
            onChangeUsername={(username) => changeValues({ username })}
          />
          <EditProfileBio
            bio={values.bio}
            excessLength={form.bioExcessLength}
            isLocked={isLocked}
            onChangeBio={(bio) => changeValues({ bio })}
          />
          <EditProfileTags
            interests={values.interests}
            interestDraft={values.interestDraft}
            isLocked={isLocked}
            onChangeInterestDraft={(interestDraft) => changeValues({ interestDraft })}
            onAddInterest={form.addInterestDraft}
            onRemoveInterest={form.removeInterest}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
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
