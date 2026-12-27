import { FontAwesome6 } from '@expo/vector-icons'
import React, { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { createCenteredStateStyles } from './centeredStateStyles'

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

const createStyles = (theme: Theme) => {
  const centeredStateStyles = createCenteredStateStyles(theme)

  return StyleSheet.create({
    container: {
      ...centeredStateStyles.container,
      gap: theme.spacing.lg,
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
      ...centeredStateStyles.texts,
      width: '100%',
    },
    title: centeredStateStyles.title,
    message: centeredStateStyles.message,
  })
}
