import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { SkeletonBlock } from '../../common/SkeletonBlock'
import { SkeletonLoadingArea } from '../../common/SkeletonLoadingArea'
import { followTestIds } from './followTestIds'

const SKELETON_ROW_KEYS = Array.from({ length: 8 }, (_, rowIndex) => `skeleton-${rowIndex}`)

/** Eight empty person rows, in the shape of FollowPersonRow. */
export const FollowListSkeleton: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return (
    <SkeletonLoadingArea testID={followTestIds.loading} style={styles.list}>
      {SKELETON_ROW_KEYS.map((rowKey) => (
        <View key={rowKey} style={styles.row}>
          <SkeletonBlock isStill width={40} height={40} radius="full" />
          <View style={styles.names}>
            <SkeletonBlock isStill width={112} height={14} radius="sm" />
            <SkeletonBlock isStill width={88} height={12} radius="sm" />
          </View>
          <SkeletonBlock isStill width={88} height={32} radius="lg" />
        </View>
      ))}
    </SkeletonLoadingArea>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    list: {
      flex: 1,
      paddingVertical: theme.spacing.sm,
      overflow: 'hidden',
    },
    row: {
      height: 64,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
    },
    names: {
      flex: 1,
      gap: theme.spacing.sm,
    },
  })
