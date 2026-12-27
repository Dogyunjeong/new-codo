import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

interface DiscoverSectionTitleProps {
  title: string
  /** A grey band between this section and the one above it */
  hasBandAbove: boolean
}

export const DiscoverSectionTitle: React.FC<DiscoverSectionTitleProps> = ({
  title,
  hasBandAbove,
}) => {
  const styles = useThemedStyles(createStyles)

  return (
    <View>
      {hasBandAbove && <View style={styles.band} />}
      <Text accessibilityRole="header" aria-level={2} style={styles.title}>
        {title}
      </Text>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    band: {
      height: 12,
      backgroundColor: theme.colors.surfaceMuted,
    },
    title: {
      ...theme.typography.sectionTitle,
      paddingTop: theme.spacing.lg,
      paddingBottom: theme.spacing.sm,
      paddingHorizontal: theme.spacing.lg,
      color: theme.colors.primaryText,
    },
  })
