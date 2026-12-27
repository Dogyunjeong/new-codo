import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useTheme } from '../../../hooks/useTheme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'

/** Explains why the form has no photo upload. */
export const JourneyCoverTip: React.FC = () => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.tip}>
      <View aria-hidden style={styles.icon}>
        <FontAwesome6 name="lightbulb" size={12} color={theme.colors.secondaryText} solid />
      </View>
      <Text style={styles.text}>{t('journey.form.coverTip')}</Text>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    tip: {
      flexDirection: 'row',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.surface,
    },
    icon: {
      marginTop: 2,
    },
    text: {
      ...theme.typography.caption,
      flex: 1,
      color: theme.colors.secondaryText,
    },
  })
