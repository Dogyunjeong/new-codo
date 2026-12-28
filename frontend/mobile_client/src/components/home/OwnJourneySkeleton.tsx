import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { SkeletonBlock } from '../common/SkeletonBlock'
import { SkeletonLoadingArea } from '../common/SkeletonLoadingArea'
import { LineRow } from '../line'
import { homeTestIds } from './homeTestIds'

/** The shape of the reader's own line while it loads */
export const OwnJourneySkeleton: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return (
    <SkeletonLoadingArea testID={homeTestIds.ownJourney.loading}>
      <View style={styles.title}>
        <SkeletonBlock width={180} height={20} />
      </View>
      <LineRow position="middle" enters="none" marker="dot" contentStyle={styles.lastStep}>
        <SkeletonBlock width={120} height={14} />
        <SkeletonBlock width="80%" height={20} />
      </LineRow>
      <LineRow position="middle" leaves="open" marker="hollow" contentStyle={styles.nextStep}>
        <SkeletonBlock width={160} height={20} />
      </LineRow>
    </SkeletonLoadingArea>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    title: {
      minHeight: 44,
      justifyContent: 'center',
      paddingLeft: theme.spacing.lg,
    },
    lastStep: {
      gap: theme.spacing.sm,
      paddingBottom: theme.spacing.lg,
    },
    nextStep: {
      minHeight: 48,
    },
  })
