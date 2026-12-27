import React, { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'

interface SectionTitleProps {
  title: string
  action?: ReactNode
}

export const SectionTitle: React.FC<SectionTitleProps> = ({ title, action }) => {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.row}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {action}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    // As high as a button, so the title sits at the same place with and without one.
    row: {
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.sm,
      paddingTop: theme.spacing.sm,
      paddingHorizontal: theme.spacing.lg,
    },
    title: {
      ...theme.typography.sectionTitle,
      flexShrink: 1,
      color: theme.colors.primaryText,
    },
  })
