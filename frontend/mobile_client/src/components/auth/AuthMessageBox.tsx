import { FontAwesome6 } from '@expo/vector-icons'
import React, { useEffect } from 'react'
import { AccessibilityInfo, Platform, StyleSheet, Text, View } from 'react-native'
import { testIds } from '../../constants/testIds'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

interface AuthMessageBoxProps {
  message: string
}

/** A problem that concerns the whole form. Problems of one field show under that field. */
export const AuthMessageBox: React.FC<AuthMessageBoxProps> = ({ message }) => {
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  useEffect(() => {
    // Android and the web announce the box through its live region, which iOS lacks.
    if (Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(message)
    }
  }, [message])

  return (
    <View
      testID={testIds.auth.errorMessage}
      accessibilityRole="alert"
      aria-live="assertive"
      style={styles.box}
    >
      <FontAwesome6
        name="circle-exclamation"
        size={16}
        color={theme.colors.danger}
        solid
        style={styles.icon}
      />
      <Text style={styles.message}>{message}</Text>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    box: {
      flexDirection: 'row',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.surface,
    },
    icon: {
      marginTop: 2,
    },
    message: {
      ...theme.typography.body,
      flex: 1,
      color: theme.colors.primaryText,
    },
  })
