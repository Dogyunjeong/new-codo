import React, { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { AccessibilityInfo, Platform, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { testIds } from '../../../constants/testIds'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { Button } from '../../common'

interface JourneySaveFailedToastProps {
  message: string
  isRetryDisabled: boolean
  onRetry: () => void
  /** Must be stable: a new function restarts the toast's timer. */
  onHidden: () => void
}

const VISIBLE_DURATION_MS = 5000

/** A toast of its own, because the shared one can't hold a button. */
export const JourneySaveFailedToast: React.FC<JourneySaveFailedToastProps> = ({
  message,
  isRetryDisabled,
  onRetry,
  onHidden,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const insets = useSafeAreaInsets()

  useEffect(() => {
    const timer = setTimeout(onHidden, VISIBLE_DURATION_MS)
    return () => clearTimeout(timer)
  }, [onHidden])

  useEffect(() => {
    // Android and the web announce the toast through its live region, which iOS lacks.
    if (Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(message)
    }
  }, [message])

  return (
    <View style={[styles.position, { bottom: insets.bottom + 24 }]}>
      <View
        testID={testIds.common.toast}
        accessibilityRole="alert"
        aria-live="assertive"
        style={styles.toast}
      >
        <Text style={styles.message}>{message}</Text>
        <Button
          testID={testIds.common.retryButton}
          title={t('journey.form.tryAgain')}
          variant="ghost"
          disabled={isRetryDisabled}
          onPress={onRetry}
          style={styles.retryButton}
          textStyle={styles.retryTitle}
        />
      </View>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    position: {
      position: 'absolute',
      left: 0,
      right: 0,
      alignItems: 'center',
      paddingHorizontal: theme.spacing.lg,
      // Only the toast itself takes touches, not the space beside it.
      pointerEvents: 'box-none',
    },
    toast: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      width: '100%',
      maxWidth: 480,
      minHeight: 48,
      paddingVertical: theme.spacing.xs,
      paddingLeft: theme.spacing.lg,
      paddingRight: theme.spacing.xs,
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
