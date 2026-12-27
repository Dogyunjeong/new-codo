import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

interface TabHeaderProps {
  title: string
}

/** The bold title on top of the Home and Discover tabs. */
export const TabHeader: React.FC<TabHeaderProps> = ({ title }) => {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.header}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    header: {
      minHeight: 52,
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.lg,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
      backgroundColor: theme.colors.background,
    },
    title: {
      ...theme.typography.logo,
      color: theme.colors.primaryText,
    },
  })
