import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { useScreenReaderFocusOnMount } from '../../hooks/auth/useScreenReaderFocusOnMount'
import { Button } from '../common/Button'
import { StateNotice } from '../common/StateNotice'
import { authTestIds } from './authTestIds'

interface ResetLinkSentNoticeProps {
  email: string
  isResendDisabled: boolean
  onBackToLogInPress: () => void
  onResendPress: () => void
}

/** Reads the same whether or not the account exists. */
export const ResetLinkSentNotice: React.FC<ResetLinkSentNoticeProps> = ({
  email,
  isResendDisabled,
  onBackToLogInPress,
  onResendPress,
}) => {
  const { t } = useTranslation()
  const noticeRef = useScreenReaderFocusOnMount()

  return (
    <View ref={noticeRef} role="status" aria-live="polite" tabIndex={-1} style={styles.status}>
      <StateNotice
        testID={authTestIds.resetLinkSentNotice}
        iconName="envelope"
        title={t('auth.forgotPassword.sentTitle')}
        message={t('auth.forgotPassword.sentMessage', { email })}
        action={
          <View style={styles.buttons}>
            <Button
              testID={authTestIds.backToLogInButton}
              title={t('auth.forgotPassword.backToLogIn')}
              size="large"
              onPress={onBackToLogInPress}
            />
            <Button
              testID={authTestIds.resendLinkButton}
              title={t('auth.forgotPassword.resend')}
              variant="ghost"
              disabled={isResendDisabled}
              onPress={onResendPress}
            />
          </View>
        }
      />
    </View>
  )
}

const styles = StyleSheet.create({
  // Only a script moves the focus here, so the browser's outline would be noise.
  status: {
    outlineStyle: 'solid',
    outlineWidth: 0,
  },
  buttons: {
    alignSelf: 'stretch',
    gap: 8,
  },
})
