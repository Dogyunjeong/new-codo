import React from 'react'
import { useTranslation } from 'react-i18next'
import { testIds } from '../../constants/testIds'
import { TextField, TextFieldProps } from '../common/TextField'

type AuthPasswordFieldProps = Omit<
  TextFieldProps,
  'label' | 'testID' | 'isPassword' | 'returnKeyType' | 'autoComplete'
> & {
  /** Tells password managers to fill in the stored password or to suggest a new one. */
  autoComplete: 'current-password' | 'new-password'
}

/** The last field of the login and sign-up forms, so its keyboard sends the form. */
export const AuthPasswordField: React.FC<AuthPasswordFieldProps> = (textFieldProps) => {
  const { t } = useTranslation()

  return (
    <TextField
      {...textFieldProps}
      testID={testIds.auth.passwordInput}
      label={t('auth.fields.password')}
      isPassword
      returnKeyType="go"
    />
  )
}
