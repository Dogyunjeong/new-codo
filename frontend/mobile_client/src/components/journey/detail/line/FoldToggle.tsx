import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import type { Theme } from '../../../../constants/theme'
import { useTheme } from '../../../../hooks/useTheme'
import { useThemedStyles } from '../../../../hooks/useThemedStyles'

interface FoldToggleProps {
  label: string
  iconName: 'chevron-down' | 'chevron-up'
}

/** "7 more steps over 12 days" with the arrow that says which way it folds */
export const FoldToggle: React.FC<FoldToggleProps> = ({ label, iconName }) => {
  const styles = useThemedStyles(createStyles)
  const theme = useTheme()

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <FontAwesome6 name={iconName} size={12} color={theme.colors.secondaryText} solid />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    label: {
      ...theme.typography.body,
      flexShrink: 1,
      fontWeight: '500',
      color: theme.colors.primaryText,
    },
  })
