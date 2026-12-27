import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { followTestIds } from './followTestIds'

const SKELETON_ROW_KEYS = Array.from({ length: 8 }, (_, rowIndex) => `skeleton-${rowIndex}`)

/** Eight empty person rows, in the shape of FollowPersonRow. */
export const FollowListSkeleton: React.FC = () => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <View
      testID={followTestIds.loading}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('common.loading')}
      aria-busy
      style={styles.list}
    >
      {SKELETON_ROW_KEYS.map((rowKey) => (
        <View key={rowKey} style={styles.row}>
          <View style={[styles.block, styles.avatar]} />
          <View style={styles.names}>
            <View style={[styles.block, styles.displayName]} />
            <View style={[styles.block, styles.username]} />
          </View>
          <View style={[styles.block, styles.button]} />
        </View>
      ))}
    </View>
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
    block: {
      borderRadius: theme.borderRadius.sm,
      backgroundColor: theme.colors.surfaceMuted,
    },
    avatar: {
      width: 40,
      height: 40,
      borderRadius: theme.borderRadius.full,
    },
    names: {
      flex: 1,
      gap: theme.spacing.sm,
    },
    displayName: {
      width: 112,
      height: 14,
    },
    username: {
      width: 88,
      height: 12,
    },
    button: {
      width: 88,
      height: 32,
      borderRadius: theme.borderRadius.lg,
    },
  })
