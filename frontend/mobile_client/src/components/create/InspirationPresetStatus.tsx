import React from 'react'
import { useTranslation } from 'react-i18next'
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useIosAnnouncement } from '../../hooks/create/useIosAnnouncement'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

interface InspirationPresetStatusProps {
  isLoading: boolean
  hasFailed: boolean
}

/**
 * Says what happens to the step that New Step was opened from. It stands above the text,
 * because Share waits for that step and the keyboard hides everything further down.
 */
export const InspirationPresetStatus: React.FC<InspirationPresetStatusProps> = ({
  isLoading,
  hasFailed,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const isFailureShown = hasFailed && !isLoading

  useIosAnnouncement(isFailureShown ? t('create.inspiration.unavailable') : null)

  if (isLoading) {
    return (
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={t('create.inspiration.loading')}
        aria-busy
        style={styles.status}
      >
        <ActivityIndicator size="small" color={theme.colors.secondaryText} />
        <Text style={styles.text}>{t('create.inspiration.loading')}</Text>
      </View>
    )
  }

  if (isFailureShown) {
    return (
      <View accessibilityRole="alert" aria-live="polite" style={styles.status}>
        <Text style={styles.text}>{t('create.inspiration.unavailable')}</Text>
      </View>
    )
  }

  return null
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    status: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingTop: theme.spacing.md,
      paddingHorizontal: theme.spacing.xxxl,
    },
    text: {
      ...theme.typography.caption,
      flexShrink: 1,
      color: theme.colors.secondaryText,
    },
  })
