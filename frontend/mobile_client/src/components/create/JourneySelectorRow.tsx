import React, { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { ShortenedText } from '../common/ShortenedText'

interface JourneySelectorRowProps {
  leading: ReactNode
  title: string
  subtitle?: string
  trailing?: ReactNode
}

/** The layout shared by every state of the journey selector. */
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
        <ShortenedText style={styles.title} maxLines={2}>
          {title}
        </ShortenedText>
        {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
      {trailing}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    // The square top corners join the row to the modal's header.
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      minHeight: 60,
      marginHorizontal: theme.spacing.lg,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      borderBottomLeftRadius: theme.borderRadius.lg,
      borderBottomRightRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.surface,
    },
    texts: {
      flex: 1,
      minWidth: 0,
    },
    title: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
    subtitle: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
  })
