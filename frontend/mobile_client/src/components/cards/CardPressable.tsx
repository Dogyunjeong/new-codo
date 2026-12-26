import React from 'react'
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native'

interface CardPressableProps {
  /** Without it the area is plain content that can't be pressed. */
  onPress?: () => void
  accessibilityLabel: string
  accessibilityHint?: string
  /** Only for on/off controls, such as like and save */
  isSelected?: boolean
  testID?: string
  style?: StyleProp<ViewStyle>
  children: React.ReactNode
}

/**
 * A pressable part of a card. Never put one inside another: each is a <button>
 * on the web, and nested buttons are invalid HTML.
 */
export const CardPressable: React.FC<CardPressableProps> = ({
  onPress,
  accessibilityLabel,
  accessibilityHint,
  isSelected,
  testID,
  style,
  children,
}) => {
  if (!onPress) {
    return (
      <View style={style} testID={testID} accessible accessibilityLabel={accessibilityLabel}>
        {children}
      </View>
    )
  }

  return (
    <Pressable
      style={({ pressed }) => [style, pressed && styles.pressed]}
      onPress={onPress}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ selected: isSelected }}
      // react-native-web ignores accessibilityState; native ignores this one.
      aria-pressed={isSelected}
    >
      {children}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.7,
  },
})
