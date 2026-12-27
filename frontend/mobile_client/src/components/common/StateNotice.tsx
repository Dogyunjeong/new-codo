import { FontAwesome6 } from '@expo/vector-icons'
import React, { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

interface StateNoticeProps {
  iconName: string
  title: string
  message?: string
  /** The button that gets the person out of this state */
  action?: ReactNode
  isAlert?: boolean
  testID: string
}

/** The layout shared by EmptyState and ErrorState. */
export const StateNotice: React.FC<StateNoticeProps> = ({
  iconName,
  title,
  message,
  action,
  isAlert = false,
  testID,
}) => {
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  return (
    <View testID={testID} style={styles.container}>
      <View style={styles.iconDisc} aria-hidden>
        <FontAwesome6 name={iconName} size={22} color={theme.colors.primaryText} solid />
      </View>
      <View
        accessibilityRole={isAlert ? 'alert' : undefined}
        aria-live={isAlert ? 'polite' : undefined}
        style={styles.texts}
      >
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        {message && <Text style={styles.message}>{message}</Text>}
      </View>
      {action}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flexGrow: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.lg,
      paddingHorizontal: theme.spacing.xxxl,
      paddingVertical: 48,
    },
    // The border keeps the disc visible on white and on grey screens.
    iconDisc: {
      width: 56,
      height: 56,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadius.full,
      backgroundColor: theme.colors.background,
    },
    texts: {
      alignItems: 'center',
      gap: theme.spacing.sm,
      width: '100%',
      maxWidth: 360,
    },
    title: {
      ...theme.typography.sectionTitle,
      textAlign: 'center',
      color: theme.colors.primaryText,
    },
    message: {
      ...theme.typography.body,
      textAlign: 'center',
      color: theme.colors.secondaryText,
    },
  })
