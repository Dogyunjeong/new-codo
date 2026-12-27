import React, { PropsWithChildren } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'

interface SettingsGroupProps extends PropsWithChildren {
  title?: string
}

export const SettingsGroup: React.FC<SettingsGroupProps> = ({ title, children }) => {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.group}>
      {title && (
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
      )}
      {children}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    group: {
      paddingVertical: theme.spacing.sm,
      backgroundColor: theme.colors.background,
    },
    title: {
      ...theme.typography.caption,
      paddingTop: theme.spacing.sm,
      paddingBottom: theme.spacing.xs,
      paddingHorizontal: theme.spacing.lg,
      color: theme.colors.secondaryText,
    },
  })
