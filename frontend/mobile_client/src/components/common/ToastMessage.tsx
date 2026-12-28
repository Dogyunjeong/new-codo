import { FontAwesome6 } from '@expo/vector-icons'
import React, { useEffect, useState } from 'react'
import { AccessibilityInfo, Animated, Keyboard, Platform, StyleSheet, Text, View } from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { testIds } from '../../constants/testIds'
import { Theme } from '../../constants/theme'
import { useIsKeyboardVisible } from '../../hooks/useIsKeyboardVisible'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getToastBottom } from './toastBottom'
import { createToastStyles } from './toastStyles'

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

/** react-native-web has no `Keyboard.metrics`; the browser moves the page itself. */
const getKeyboardHeight = () => Keyboard.metrics?.()?.height ?? 0

export const ToastMessage: React.FC<ToastMessageProps> = ({ message, variant, onHidden }) => {
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const insets = useSafeAreaInsets()
  const isReducedMotion = useReducedMotion()
  const [opacity] = useState(() => new Animated.Value(0))
  const [keyboardHeight] = useState(getKeyboardHeight)
  const isKeyboardVisible = useIsKeyboardVisible()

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
          bottom: getToastBottom({
            isKeyboardVisible,
            keyboardHeight,
            safeAreaBottom: insets.bottom,
            gap: theme.spacing.lg,
          }),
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

const createStyles = (theme: Theme) => {
  const toastStyles = createToastStyles(theme)

  return StyleSheet.create({
    position: {
      ...toastStyles.position,
      // The toast has nothing to press, so everything under it stays usable.
      pointerEvents: 'none',
    },
    toast: {
      ...toastStyles.box,
      ...toastStyles.boxWidth,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      ...theme.shadows.lg,
    },
    message: toastStyles.message,
  })
}
