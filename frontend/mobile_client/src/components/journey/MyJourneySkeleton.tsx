import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { SkeletonBlock } from '../common/SkeletonBlock'

interface MyJourneySkeletonProps {
  nameWidth: number
  wordsWidth: number
}

/** A loading journey: its name, its last step, and the short line with the ring. */
export const MyJourneySkeleton: React.FC<MyJourneySkeletonProps> = ({ nameWidth, wordsWidth }) => {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.journey}>
      <SkeletonBlock width={nameWidth} height={20} />
      <SkeletonBlock width={120} height={12} />
      <SkeletonBlock width={wordsWidth} height={12} style={styles.words} />
      <View style={styles.line}>
        <SkeletonBlock width="100%" height={3} style={styles.trace} />
        <SkeletonBlock width={32} height={32} radius="full" style={styles.ring} />
      </View>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    journey: {
      gap: 10,
      paddingTop: theme.spacing.xxl,
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.xl,
    },
    words: {
      maxWidth: '100%',
    },
    line: {
      height: 48,
      marginTop: 6,
    },
    trace: {
      position: 'absolute',
      top: 11,
    },
    ring: {
      position: 'absolute',
      top: -4,
      right: 0,
    },
  })
