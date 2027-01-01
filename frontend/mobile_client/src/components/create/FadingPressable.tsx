import React, { ReactNode } from 'react'
import { Pressable, PressableProps, StyleProp, StyleSheet, ViewStyle } from 'react-native'

interface FadingPressableProps extends Omit<PressableProps, 'disabled' | 'style' | 'children'> {
  isDisabled: boolean
  style?: StyleProp<ViewStyle>
  children: ReactNode
}

/** A pressable part of the New Step form. It fades while it is pressed or disabled. */
export const FadingPressable: React.FC<FadingPressableProps> = ({
  isDisabled,
  style,
  children,
  ...pressableProps
}) => (
  <Pressable
    {...pressableProps}
    disabled={isDisabled}
    aria-disabled={isDisabled}
    style={({ pressed }) => [style, pressed && styles.pressed, isDisabled && styles.disabled]}
  >
    {children}
  </Pressable>
)

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.7,
  },
  disabled: {
    opacity: 0.5,
  },
})
