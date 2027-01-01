import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { SkeletonBlock } from '../../common/SkeletonBlock'
import { SkeletonLoadingArea } from '../../common/SkeletonLoadingArea'

const ROW_KEYS = ['first', 'second', 'third']

export const CommentsSkeleton: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return (
    <SkeletonLoadingArea style={styles.rows}>
      {ROW_KEYS.map((rowKey) => (
        <View key={rowKey} style={styles.row}>
          <SkeletonBlock width={32} height={32} radius="full" />
          <View style={styles.texts}>
            <SkeletonBlock width={120} height={12} />
            <SkeletonBlock width="90%" height={12} />
          </View>
        </View>
      ))}
    </SkeletonLoadingArea>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    rows: {
      gap: theme.spacing.xxl,
      paddingHorizontal: theme.spacing.md,
      paddingTop: theme.spacing.sm,
      paddingBottom: theme.spacing.xxl,
    },
    row: {
      flexDirection: 'row',
      gap: theme.spacing.md,
    },
    texts: {
      flex: 1,
      gap: theme.spacing.sm,
    },
  })
