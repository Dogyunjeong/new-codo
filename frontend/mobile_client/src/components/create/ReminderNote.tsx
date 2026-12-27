import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

export const ReminderNote: React.FC = () => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.note}>
      <View aria-hidden style={styles.icon}>
        <FontAwesome6 name="lightbulb" size={12} color={theme.colors.primaryText} solid />
      </View>
      <Text style={styles.text}>{t('create.reminder')}</Text>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    note: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginTop: theme.spacing.lg,
      marginHorizontal: theme.spacing.lg,
      padding: theme.spacing.lg,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.surface,
    },
    icon: {
      paddingTop: theme.spacing.xs,
    },
    text: {
      ...theme.typography.caption,
      flex: 1,
      lineHeight: 20,
      color: theme.colors.secondaryText,
    },
  })
