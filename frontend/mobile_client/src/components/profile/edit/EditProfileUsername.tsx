import type { UsernameErrorCode } from '@base/shared-api-controllers/firestore'
import { USERNAME_MAX_LENGTH } from '@base/shared-types'
import React, { Ref } from 'react'
import { useTranslation } from 'react-i18next'
import type { TextInput } from 'react-native'
import { useIosAnnouncement } from '../../../hooks/create/useIosAnnouncement'
import { TextField } from '../../common/TextField'
import { editProfileTestIds } from './editProfileTestIds'

interface EditProfileUsernameProps {
  username: string
  /** Why this username can't be saved, as far as it is known */
  problem?: UsernameErrorCode
  isLocked: boolean
  inputRef: Ref<TextInput>
  onChangeUsername: (username: string) => void
}

export const EditProfileUsername: React.FC<EditProfileUsernameProps> = ({
  username,
  problem,
  isLocked,
  inputRef,
  onChangeUsername,
}) => {
  const { t } = useTranslation()
  const errorMessage = problem && t(`profile.edit.username.${problem}`)

  // The answer comes after the typing, so it has to be read aloud.
  useIosAnnouncement(errorMessage ?? null)

  return (
    <TextField
      ref={inputRef}
      testID={editProfileTestIds.usernameInput}
      label={t('profile.edit.username.label')}
      value={username}
      onChangeText={onChangeUsername}
      helperText={t('profile.edit.username.help')}
      errorMessage={errorMessage}
      maxLength={USERNAME_MAX_LENGTH}
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete="off"
      spellCheck={false}
      editable={!isLocked}
    />
  )
}
