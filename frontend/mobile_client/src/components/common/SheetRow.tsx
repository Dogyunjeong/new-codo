import React, { ReactNode } from 'react'
import { Pressable, PressableProps, StyleProp, StyleSheet, ViewStyle } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { createFullWidthRowStyle } from './fullWidthRowStyle'

interface SheetRowProps extends Omit<PressableProps, 'style' | 'children'> {
  /** What a press looks like: the row gets a grey background, or it fades. */
  pressedLook: 'highlighted' | 'faded'
  style?: StyleProp<ViewStyle>
  children: ReactNode
}

/** A row to press in a BottomSheet, as wide as the sheet. */
export const SheetRow: React.FC<SheetRowProps> = ({
  pressedLook,
  style,
  children,
  ...pressableProps
}) => {
  const styles = useThemedStyles(createStyles)

  return (
    <Pressable
      {...pressableProps}
      style={({ pressed }) => [styles.row, style, pressed && styles[pressedLook]]}
    >
      {children}
    </Pressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: createFullWidthRowStyle(theme),
    highlighted: {
      backgroundColor: theme.colors.surfaceMuted,
    },
    faded: {
      opacity: 0.7,
    },
  })
