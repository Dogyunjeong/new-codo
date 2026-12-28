import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import type { ShareFailureReason } from '../../hooks/create/shareFailure'
import { useIosAnnouncement } from '../../hooks/create/useIosAnnouncement'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { ToastActionButton } from '../common/ToastActionButton'
import { createToastStyles } from '../common/toastStyles'
import { createTestIds } from './createTestIds'

interface ShareErrorNoticeProps {
  reason: ShareFailureReason
  /** For a failure that trying again can fix */
  shareFailedMessage: string
  onRetry: () => void
  isRetryDisabled: boolean
  onRemoveInspiration: () => void
  isRemoveDisabled: boolean
}

const REFUSED_INSPIRATION_MESSAGE_KEYS = {
  missing: 'create.shareFailedInspirationMissing',
  private: 'create.shareFailedInspirationPrivate',
} as const

/** Looks like a toast. A real one would be hidden behind the modal on Android and the web. */
export const ShareErrorNotice: React.FC<ShareErrorNoticeProps> = ({
  reason,
  shareFailedMessage,
  onRetry,
  isRetryDisabled,
  onRemoveInspiration,
  isRemoveDisabled,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  const message =
    reason === 'other' ? shareFailedMessage : t(REFUSED_INSPIRATION_MESSAGE_KEYS[reason])
  // Sharing again can't help while the same inspiration is in the step.
  const isInspirationRefused = reason !== 'other'

  useIosAnnouncement(message)

  return (
    <View testID={createTestIds.shareError} style={styles.notice}>
      <FontAwesome6 name="circle-exclamation" size={16} color={theme.colors.onPrimary} solid />
      <Text accessibilityRole="alert" aria-live="assertive" style={styles.message}>
        {message}
      </Text>
      {isInspirationRefused && (
        <ToastActionButton
          testID={createTestIds.shareErrorRemoveInspirationButton}
          title={t('create.removeRefusedInspiration')}
          accessibilityLabel={t('create.inspiration.remove')}
          isDisabled={isRemoveDisabled}
          onPress={onRemoveInspiration}
        />
      )}
      {!isInspirationRefused && (
        <ToastActionButton
          testID={createTestIds.shareErrorRetryButton}
          title={t('create.tryAgain')}
          isDisabled={isRetryDisabled}
          onPress={onRetry}
        />
      )}
    </View>
  )
}

const createStyles = (theme: Theme) => {
  const toastStyles = createToastStyles(theme)

  return StyleSheet.create({
    notice: {
      ...toastStyles.box,
      marginTop: theme.spacing.sm,
      marginBottom: theme.spacing.lg,
      paddingLeft: theme.spacing.lg,
      paddingRight: theme.spacing.sm,
    },
    message: {
      ...toastStyles.message,
      paddingVertical: theme.spacing.md,
    },
  })
}
