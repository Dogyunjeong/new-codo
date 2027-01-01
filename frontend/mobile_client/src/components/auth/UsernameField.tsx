import React from 'react'
import { useTranslation } from 'react-i18next'
import { TextField, TextFieldProps } from '../common/TextField'
import { authTestIds } from './authTestIds'

type UsernameFieldProps = Omit<TextFieldProps, 'label' | 'testID'>

export const UsernameField: React.FC<UsernameFieldProps> = (textFieldProps) => {
  const { t } = useTranslation()

  return (
    <TextField
      {...textFieldProps}
      testID={authTestIds.usernameInput}
      label={t('auth.fields.username')}
      autoComplete="username"
      autoCapitalize="none"
      autoCorrect={false}
    />
  )
}
