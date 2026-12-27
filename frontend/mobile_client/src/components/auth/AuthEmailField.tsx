import React from 'react'
import { useTranslation } from 'react-i18next'
import { testIds } from '../../constants/testIds'
import { TextField, TextFieldProps } from '../common/TextField'

type AuthEmailFieldProps = Omit<TextFieldProps, 'label' | 'placeholder' | 'testID'>

export const AuthEmailField: React.FC<AuthEmailFieldProps> = (textFieldProps) => {
  const { t } = useTranslation()

  return (
    <TextField
      {...textFieldProps}
      testID={testIds.auth.emailInput}
      label={t('auth.fields.email')}
      placeholder={t('auth.fields.emailPlaceholder')}
      keyboardType="email-address"
      autoComplete="email"
      autoCapitalize="none"
      autoCorrect={false}
    />
  )
}
