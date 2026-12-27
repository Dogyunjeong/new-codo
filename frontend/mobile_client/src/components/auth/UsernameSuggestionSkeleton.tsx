import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Animated, Platform, StyleSheet, View } from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { authTestIds } from './authTestIds'

const HALF_PULSE_DURATION_MS = 700
const BLOCK_WIDTHS = [76, 68, 80]

/** Holds the place of the word blocks and the username until the first one is made. */
export const UsernameSuggestionSkeleton: React.FC = () => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const isReducedMotion = useReducedMotion()
  const [opacity] = useState(() => new Animated.Value(1))

  useEffect(() => {
    if (isReducedMotion) {
      return
    }

    const pulseSettings = {
      duration: HALF_PULSE_DURATION_MS,
      useNativeDriver: Platform.OS !== 'web',
    }
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.5, ...pulseSettings }),
        Animated.timing(opacity, { toValue: 1, ...pulseSettings }),
      ])
    )

    pulse.start()

    return () => pulse.stop()
  }, [isReducedMotion, opacity])

  return (
    <Animated.View
      testID={authTestIds.usernameSuggestionLoading}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('common.loading')}
      aria-busy
      style={[styles.skeleton, { opacity }]}
    >
      <View style={styles.blocks}>
        {BLOCK_WIDTHS.map((width) => (
          <View key={width} style={[styles.block, { width }]} />
        ))}
      </View>
      <View style={styles.username} />
    </Animated.View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    skeleton: {
      alignItems: 'center',
      gap: theme.spacing.lg,
    },
    blocks: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
    },
    block: {
      flexShrink: 1,
      height: 48,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.border,
    },
    username: {
      width: 160,
      height: 24,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.border,
    },
  })
