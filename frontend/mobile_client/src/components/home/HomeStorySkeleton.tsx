import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { SkeletonBlock } from '../common/SkeletonBlock'
import { LineRow } from '../line'

/** The shape of one journey's line while it loads */
export const HomeStorySkeleton: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.story}>
      <View style={styles.title}>
        <SkeletonBlock width={220} height={20} />
      </View>
      <LineRow position="middle" enters="none" marker="dot" contentStyle={styles.step}>
        <SkeletonBlock width={120} height={14} />
        <SkeletonBlock width="100%" height={72} style={styles.words} />
      </LineRow>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    story: {
      backgroundColor: theme.colors.background,
      paddingTop: theme.spacing.sm,
      paddingBottom: theme.spacing.md,
    },
    title: {
      minHeight: 44,
      justifyContent: 'center',
      paddingLeft: theme.spacing.lg,
    },
    step: {
      paddingRight: theme.spacing.lg,
    },
    words: {
      marginTop: theme.spacing.lg,
      marginBottom: 80,
    },
  })
