import { FontAwesome6 } from '@expo/vector-icons'
import React, { useEffect, useState } from 'react'
import { AccessibilityInfo, Animated, Keyboard, Platform, StyleSheet, Text, View } from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { testIds } from '../../constants/testIds'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

export type ToastVariant = 'success' | 'error' | 'info'

interface ToastMessageProps {
  message: string
  variant: ToastVariant
  /** Must be stable: a new function restarts the toast's timer. */
  onHidden: () => void
}

const ICON_NAMES: Record<ToastVariant, string> = {
  success: 'circle-check',
  error: 'circle-exclamation',
  info: 'circle-info',
}

const FADE_DURATION_MS = 200
const VISIBLE_DURATION_MS = 4000

/** The height of AppTabBar without the safe area */
const TAB_BAR_HEIGHT = 68

/** react-native-web has no `Keyboard.metrics`; the browser moves the page itself. */
const getKeyboardHeight = () => Keyboard.metrics?.()?.height ?? 0

export const ToastMessage: React.FC<ToastMessageProps> = ({ message, variant, onHidden }) => {
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const insets = useSafeAreaInsets()
  const isReducedMotion = useReducedMotion()
  const [opacity] = useState(() => new Animated.Value(0))
  const [keyboardHeight] = useState(getKeyboardHeight)

  useEffect(() => {
    const fadeSettings = {
      duration: isReducedMotion ? 0 : FADE_DURATION_MS,
      useNativeDriver: Platform.OS !== 'web',
    }
    const animation = Animated.sequence([
      Animated.timing(opacity, { toValue: 1, ...fadeSettings }),
      Animated.delay(VISIBLE_DURATION_MS),
      Animated.timing(opacity, { toValue: 0, ...fadeSettings }),
    ])

    animation.start(({ finished }) => {
      if (finished) {
        onHidden()
      }
    })

    return () => animation.stop()
  }, [isReducedMotion, onHidden, opacity])

  useEffect(() => {
    // Android and the web announce the toast through its live region, which iOS lacks.
    if (Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(message)
    }
  }, [message])

  return (
    <View
      style={[
        styles.position,
        {
          bottom: Math.max(TAB_BAR_HEIGHT, keyboardHeight) + insets.bottom + theme.spacing.lg,
        },
      ]}
    >
      <Animated.View
        testID={testIds.common.toast}
        accessibilityRole="alert"
        aria-live={variant === 'error' ? 'assertive' : 'polite'}
        style={[styles.toast, { opacity }]}
      >
        <FontAwesome6
          name={ICON_NAMES[variant]}
          size={16}
          color={theme.colors.onPrimary}
          solid
        />
        <Text style={styles.message}>{message}</Text>
      </Animated.View>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    position: {
      position: 'absolute',
      left: 0,
      right: 0,
      alignItems: 'center',
      paddingHorizontal: theme.spacing.lg,
      // The toast has nothing to press, so everything under it stays usable.
      pointerEvents: 'none',
    },
    toast: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      width: '100%',
      maxWidth: 480,
      minHeight: 48,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.primary,
      ...theme.shadows.lg,
    },
    message: {
      ...theme.typography.body,
      flex: 1,
      color: theme.colors.onPrimary,
    },
  })
