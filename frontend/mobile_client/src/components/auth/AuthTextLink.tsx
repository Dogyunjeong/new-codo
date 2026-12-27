import React from 'react'
import { Pressable, StyleProp, StyleSheet, Text, TextStyle, ViewStyle } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

interface AuthTextLinkProps {
  title: string
  onPress: () => void
  disabled?: boolean
  style?: StyleProp<ViewStyle>
  textStyle?: StyleProp<TextStyle>
  testID: string
}

/** Text that leads to another auth screen. It is always 44pt high to touch. */
export const AuthTextLink: React.FC<AuthTextLinkProps> = ({
  title,
  onPress,
  disabled = false,
  style,
  textStyle,
  testID,
}) => {
  const styles = useThemedStyles(createStyles)

  return (
    <Pressable
      testID={testID}
      onPress={() => onPress()}
      disabled={disabled}
      accessibilityRole="link"
      aria-disabled={disabled}
      style={({ pressed }) => [styles.link, pressed && styles.pressed, style]}
    >
      <Text style={[styles.title, textStyle]}>{title}</Text>
    </Pressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    link: {
      minHeight: 44,
      justifyContent: 'center',
    },
    pressed: {
      opacity: 0.7,
    },
    title: {
      ...theme.typography.button,
      color: theme.colors.primaryText,
      textDecorationLine: 'underline',
    },
  })
