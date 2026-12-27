import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useIosAnnouncement } from '../../hooks/create/useIosAnnouncement'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Button } from '../common/Button'
import { createTestIds } from './createTestIds'

interface ShareErrorNoticeProps {
  onRetry: () => void
  isRetryDisabled: boolean
}

/** Looks like a toast. A real one would be hidden behind the modal on Android and the web. */
export const ShareErrorNotice: React.FC<ShareErrorNoticeProps> = ({ onRetry, isRetryDisabled }) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  useIosAnnouncement(t('create.shareFailed'))

  return (
    <View testID={createTestIds.shareError} style={styles.notice}>
      <FontAwesome6 name="circle-exclamation" size={16} color={theme.colors.onPrimary} solid />
      <Text accessibilityRole="alert" aria-live="assertive" style={styles.message}>
        {t('create.shareFailed')}
      </Text>
      <Button
        testID={createTestIds.shareErrorRetryButton}
        title={t('create.tryAgain')}
        variant="ghost"
        disabled={isRetryDisabled}
        onPress={onRetry}
        style={styles.retryButton}
        textStyle={styles.retryTitle}
      />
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
      color: theme.colors.onPrimary,
    },
    retryButton: {
      paddingHorizontal: theme.spacing.sm,
    },
    retryTitle: {
      color: theme.colors.onPrimary,
    },
  })
