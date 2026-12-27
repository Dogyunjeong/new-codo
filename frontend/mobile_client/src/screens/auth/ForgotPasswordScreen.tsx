import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text } from 'react-native'
import { AuthEmailField } from '../../components/auth/AuthEmailField'
import { AuthMessageBox } from '../../components/auth/AuthMessageBox'
import { AuthScreenFrame } from '../../components/auth/AuthScreenFrame'
import { authTestIds } from '../../components/auth/authTestIds'
import { ResetLinkSentNotice } from '../../components/auth/ResetLinkSentNotice'
import { Button } from '../../components/common/Button'
import { ScreenHeader } from '../../components/common/ScreenHeader'
import { Theme } from '../../constants/theme'
import { useForgotPasswordForm } from '../../hooks/auth/useForgotPasswordForm'
import { useThemedStyles } from '../../hooks/useThemedStyles'

interface ForgotPasswordScreenProps {
  onBackToLogInPress: () => void
}

export const ForgotPasswordScreen: React.FC<ForgotPasswordScreenProps> = ({
  onBackToLogInPress,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const {
    email,
    changeEmail,
    emailErrorKey,
    registerInput,
    messageKey,
    isSending,
    sentToEmail,
    isResendDisabled,
    submit,
    resend,
  } = useForgotPasswordForm()
  const message = messageKey && t(messageKey)
  const header = (
    <ScreenHeader
      testID={authTestIds.forgotPasswordHeader}
      title={t('auth.forgotPassword.title')}
      onBackPress={onBackToLogInPress}
    />
  )

  if (sentToEmail) {
    return (
      <AuthScreenFrame header={header} contentStyle={styles.sentContent}>
        <ResetLinkSentNotice
          email={sentToEmail}
          isResendDisabled={isResendDisabled}
          onBackToLogInPress={onBackToLogInPress}
          onResendPress={resend}
        />
      </AuthScreenFrame>
    )
  }

  return (
    <AuthScreenFrame header={header} message={message} contentStyle={styles.content}>
      <Text style={styles.help}>{t('auth.forgotPassword.help')}</Text>
      {message && <AuthMessageBox message={message} />}
      <AuthEmailField
        ref={registerInput('email')}
        value={email}
        onChangeText={changeEmail}
        errorMessage={emailErrorKey && t(emailErrorKey)}
        editable={!isSending}
        returnKeyType="send"
        onSubmitEditing={submit}
      />
      <Button
        testID={authTestIds.sendResetLinkButton}
        title={t(isSending ? 'auth.forgotPassword.submitting' : 'auth.forgotPassword.submit')}
        size="large"
        disabled={isSending}
        onPress={submit}
      />
    </AuthScreenFrame>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    content: {
      gap: theme.spacing.xxl,
      paddingVertical: theme.spacing.xxl,
    },
    // The notice brings its own margins.
    sentContent: {
      paddingHorizontal: 0,
    },
    help: {
      ...theme.typography.body,
      color: theme.colors.secondaryText,
    },
  })
