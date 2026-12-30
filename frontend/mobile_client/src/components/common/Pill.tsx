import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import {
  LayoutChangeEvent,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

export type PillSize = 'small' | 'medium'

export interface PillProps {
  label: string
  active?: boolean
  /** Without it the pill is a plain tag; with it, a button. */
  onPress?: () => void
  /** Only for a pill with `onPress`; the caller decides how it looks */
  disabled?: boolean
  size?: PillSize
  /** A FontAwesome6 icon name */
  iconName?: string
  backgroundColor?: string
  style?: StyleProp<ViewStyle>
  textStyle?: StyleProp<TextStyle>
  testID?: string
  accessibilityLabel?: string
  /** `tab` is for pills that switch between views, inside a `tablist`. */
  accessibilityRole?: 'button' | 'tab'
  onLayout?: (event: LayoutChangeEvent) => void
}

const ICON_SIZES: Record<PillSize, number> = { small: 12, medium: 14 }

/** Extends the touch area above and below the pill to 44pt. */
const TOUCH_AREAS = {
  small: { top: 10, bottom: 10 },
  medium: { top: 7, bottom: 7 },
}

export const Pill: React.FC<PillProps> = ({
  label,
  active = false,
  onPress,
  disabled = false,
  size = 'small',
  iconName,
  backgroundColor,
  style,
  textStyle,
  testID,
  accessibilityLabel,
  accessibilityRole = 'button',
  onLayout,
}) => {
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  const content = (
    <>
      {iconName && (
        <FontAwesome6
          name={iconName}
          size={ICON_SIZES[size]}
          color={active ? theme.colors.onPrimary : theme.colors.primaryText}
          solid
        />
      )}
      <Text
        style={[styles.label, styles[`${size}Label`], active && styles.activeLabel, textStyle]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </>
  )

  if (!onPress) {
    return (
      <View
        testID={testID}
        onLayout={onLayout}
        accessible={accessibilityLabel !== undefined}
        accessibilityLabel={accessibilityLabel}
        style={[
          styles.pill,
          styles[size],
          styles.tag,
          active && styles.active,
          backgroundColor !== undefined && { backgroundColor },
          style,
        ]}
      >
        {content}
      </View>
    )
  }

  return (
    <Pressable
      testID={testID}
      onLayout={onLayout}
      onPress={() => onPress()}
      disabled={disabled}
      hitSlop={TOUCH_AREAS[size]}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel ?? label}
      aria-selected={active}
      aria-disabled={disabled}
      style={({ pressed }) => [
        styles.pill,
        styles[size],
        styles.pressable,
        active && styles.active,
        backgroundColor !== undefined && { backgroundColor },
        pressed && styles.pressed,
        style,
      ]}
    >
      {content}
    </Pressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.xs,
      borderRadius: theme.borderRadius.full,
      borderWidth: 1,
    },
    small: {
      minHeight: 24,
      paddingHorizontal: 11,
    },
    medium: {
      minHeight: 30,
      paddingHorizontal: 15,
    },
    tag: {
      borderColor: 'transparent',
      backgroundColor: theme.colors.surfaceMuted,
    },
    pressable: {
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.background,
    },
    active: {
      borderColor: theme.colors.primary,
      backgroundColor: theme.colors.primary,
    },
    pressed: {
      opacity: 0.7,
    },
    label: {
      flexShrink: 1,
      color: theme.colors.primaryText,
    },
    smallLabel: {
      ...theme.typography.caption,
    },
    mediumLabel: {
      ...theme.typography.body,
    },
    activeLabel: {
      color: theme.colors.onPrimary,
    },
  })
