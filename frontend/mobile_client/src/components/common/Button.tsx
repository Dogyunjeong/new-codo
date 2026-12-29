import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native'
import { Theme, ThemeColors } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { ShortenedText } from './ShortenedText'

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
export type ButtonSize = 'small' | 'medium' | 'large'

export interface ButtonProps {
  title: string
  onPress?: () => void
  variant?: ButtonVariant
  size?: ButtonSize
  disabled?: boolean
  /** Shows a spinner in place of the title and ignores presses. */
  loading?: boolean
  fullWidth?: boolean
  /** How many times its normal size the title may reach, such as less in a bar */
  maxTextGrowth?: number
  /** A FontAwesome6 icon name, brand icons included */
  iconName?: string
  style?: StyleProp<ViewStyle>
  textStyle?: StyleProp<TextStyle>
  testID?: string
  accessibilityLabel?: string
}

const CONTENT_COLORS: Record<ButtonVariant, keyof ThemeColors> = {
  primary: 'onPrimary',
  secondary: 'primaryText',
  outline: 'primaryText',
  ghost: 'primaryText',
  danger: 'onPrimary',
}

/** Extends the touch area of the 32pt small button to 44pt. */
const SMALL_BUTTON_TOUCH_AREA = { top: 6, bottom: 6 }

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'medium',
  disabled = false,
  loading = false,
  fullWidth = false,
  maxTextGrowth,
  iconName,
  style,
  textStyle,
  testID,
  accessibilityLabel = title,
}) => {
  const theme = useTheme()
  const styles = useThemedStyles(createStyles, maxTextGrowth)
  const contentColor = theme.colors[disabled ? 'primaryText' : CONTENT_COLORS[variant]]
  const isInactive = disabled || loading

  return (
    <Pressable
      testID={testID}
      onPress={() => onPress?.()}
      disabled={isInactive}
      hitSlop={size === 'small' ? SMALL_BUTTON_TOUCH_AREA : undefined}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      aria-disabled={isInactive}
      aria-busy={loading}
      style={({ pressed }) => [
        styles.button,
        styles[variant],
        styles[size],
        fullWidth && styles.fullWidth,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {/* The hidden title keeps the button's width while it loads. */}
      <View style={[styles.content, loading && styles.hiddenContent]}>
        {iconName && <FontAwesome6 name={iconName} size={16} color={contentColor} solid />}
        <ShortenedText style={[styles.title, { color: contentColor }, textStyle]} maxLines={1}>
          {title}
        </ShortenedText>
      </View>
      {loading && (
        <ActivityIndicator style={StyleSheet.absoluteFill} color={contentColor} size="small" />
      )}
    </Pressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    button: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: theme.spacing.xs,
      borderWidth: 1,
      borderColor: 'transparent',
      borderRadius: theme.borderRadius.lg,
    },
    primary: {
      backgroundColor: theme.colors.primary,
    },
    secondary: {
      backgroundColor: theme.colors.surfaceMuted,
    },
    outline: {
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.background,
    },
    ghost: {
      backgroundColor: 'transparent',
    },
    danger: {
      backgroundColor: theme.colors.danger,
    },
    small: {
      minHeight: 32,
      paddingHorizontal: theme.spacing.md,
    },
    medium: {
      minHeight: 44,
      paddingHorizontal: theme.spacing.lg,
    },
    large: {
      minHeight: 48,
      paddingHorizontal: theme.spacing.xl,
    },
    fullWidth: {
      alignSelf: 'stretch',
    },
    pressed: {
      opacity: 0.7,
    },
    disabled: {
      backgroundColor: theme.colors.surfaceMuted,
      opacity: 0.6,
    },
    content: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    hiddenContent: {
      opacity: 0,
    },
    title: {
      ...theme.typography.button,
      textAlign: 'center',
      flexShrink: 1,
    },
  })
