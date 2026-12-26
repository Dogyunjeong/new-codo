import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { Pressable, StyleProp, StyleSheet, ViewStyle } from 'react-native'
import { useTheme } from '../../hooks/useTheme'

export interface IconButtonProps {
  /** A FontAwesome6 icon name */
  iconName: string
  /** Read aloud by screen readers, because the button has no text */
  accessibilityLabel: string
  onPress: () => void
  disabled?: boolean
  style?: StyleProp<ViewStyle>
  testID?: string
}

export const IconButton: React.FC<IconButtonProps> = ({
  iconName,
  accessibilityLabel,
  onPress,
  disabled = false,
  style,
  testID,
}) => {
  const theme = useTheme()

  return (
    <Pressable
      testID={testID}
      onPress={() => onPress()}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      aria-disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <FontAwesome6 name={iconName} size={18} color={theme.colors.primaryText} solid />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  disabled: {
    opacity: 0.5,
  },
})
