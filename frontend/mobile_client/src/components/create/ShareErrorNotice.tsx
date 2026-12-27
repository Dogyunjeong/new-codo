import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import type { ShareFailureReason } from '../../hooks/create/shareFailure'
import { useIosAnnouncement } from '../../hooks/create/useIosAnnouncement'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Button } from '../common/Button'
import { createTestIds } from './createTestIds'

interface ShareErrorNoticeProps {
  reason: ShareFailureReason
  onRetry: () => void
  isRetryDisabled: boolean
  onRemoveInspiration: () => void
  isRemoveDisabled: boolean
}

const MESSAGE_KEYS = {
  other: 'create.shareFailed',
  missing: 'create.shareFailedInspirationMissing',
  private: 'create.shareFailedInspirationPrivate',
} as const

/** Looks like a toast. A real one would be hidden behind the modal on Android and the web. */
export const ShareErrorNotice: React.FC<ShareErrorNoticeProps> = ({
  reason,
  onRetry,
  isRetryDisabled,
  onRemoveInspiration,
  isRemoveDisabled,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  const message = t(MESSAGE_KEYS[reason])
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
        <Button
          testID={createTestIds.shareErrorRemoveInspirationButton}
          title={t('create.removeRefusedInspiration')}
          accessibilityLabel={t('create.inspiration.remove')}
          variant="ghost"
          disabled={isRemoveDisabled}
          onPress={onRemoveInspiration}
          style={styles.actionButton}
          textStyle={styles.actionTitle}
        />
      )}
      {!isInspirationRefused && (
        <Button
          testID={createTestIds.shareErrorRetryButton}
          title={t('create.tryAgain')}
          variant="ghost"
          disabled={isRetryDisabled}
          onPress={onRetry}
          style={styles.actionButton}
          textStyle={styles.actionTitle}
        />
      )}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    notice: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      minHeight: 48,
      marginTop: theme.spacing.sm,
      marginBottom: theme.spacing.lg,
      marginHorizontal: theme.spacing.lg,
      paddingLeft: theme.spacing.lg,
      paddingRight: theme.spacing.sm,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.primary,
    },
    message: {
      ...theme.typography.body,
      flex: 1,
      paddingVertical: theme.spacing.md,
      color: theme.colors.onPrimary,
    },
    actionButton: {
      paddingHorizontal: theme.spacing.sm,
    },
    actionTitle: {
      color: theme.colors.onPrimary,
    },
  })
