import React from 'react'
import { useTranslation } from 'react-i18next'
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import { testIds } from '../../constants/testIds'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

export interface LoadingStateProps {
  /** Shown under the spinner. Screen readers hear "Loading…" without it. */
  message?: string
  testID?: string
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  message,
  testID = testIds.common.loadingIndicator,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={message ?? t('common.loading')}
      aria-busy
      style={styles.container}
    >
      <ActivityIndicator size="large" color={theme.colors.primary} />
      {message && <Text style={styles.message}>{message}</Text>}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flexGrow: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.xxxl,
      paddingVertical: 48,
    },
    message: {
      ...theme.typography.body,
      textAlign: 'center',
      color: theme.colors.secondaryText,
    },
  })
