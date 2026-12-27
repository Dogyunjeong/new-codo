import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

interface StepMenuRowProps {
  /** A FontAwesome6 icon name */
  iconName: string
  isIconFilled?: boolean
  label: string
  isDestructive?: boolean
  onPress: () => void
  testID: string
}

export const StepMenuRow: React.FC<StepMenuRowProps> = ({
  iconName,
  isIconFilled = true,
  label,
  isDestructive = false,
  onPress,
  testID,
}) => {
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const color = isDestructive ? theme.colors.danger : theme.colors.primaryText

  return (
    <Pressable
      testID={testID}
      onPress={() => onPress()}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.icon}>
        <FontAwesome6 name={iconName} size={18} color={color} solid={isIconFilled} />
      </View>
      <Text style={[styles.label, { color }]}>{label}</Text>
    </Pressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      minHeight: 56,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
    },
    pressed: {
      backgroundColor: theme.colors.surfaceMuted,
    },
    icon: {
      width: 24,
      alignItems: 'center',
    },
    label: {
      ...theme.typography.body,
      flex: 1,
      fontSize: 16,
      lineHeight: 24,
    },
  })
