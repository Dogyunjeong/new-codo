import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { SectionBand } from '../common/SectionBand'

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
      {hasBandAbove && <SectionBand />}
      <Text accessibilityRole="header" aria-level={2} style={styles.title}>
        {title}
      </Text>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    title: {
      ...theme.typography.sectionTitle,
      paddingTop: theme.spacing.lg,
      paddingBottom: theme.spacing.sm,
      paddingHorizontal: theme.spacing.lg,
      color: theme.colors.primaryText,
    },
  })
