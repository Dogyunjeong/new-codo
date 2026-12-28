import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { fontFamilies, type Theme } from '../../constants/theme'

interface JourneySelectorRowProps {
  leading?: React.ReactNode
  title: string
  subtitle?: string
  trailing?: React.ReactNode
}

/** The one line that names the journey, or says why there is none yet. */
export const JourneySelectorRow: React.FC<JourneySelectorRowProps> = ({
  leading,
  title,
  subtitle,
  trailing,
}) => {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.row}>
      {leading}
      <View style={styles.texts}>
        <Text numberOfLines={1} style={styles.title}>
          {title}
        </Text>
        {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
      {trailing}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      minHeight: 44,
      paddingHorizontal: theme.spacing.lg,
    },
    texts: {
      flexShrink: 1,
    },
    title: {
      ...theme.typography.sectionTitle,
      fontFamily: fontFamilies.medium,
      color: theme.colors.primaryText,
    },
    subtitle: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
  })
