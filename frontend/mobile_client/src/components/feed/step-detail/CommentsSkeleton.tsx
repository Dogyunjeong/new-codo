import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { SkeletonBlock } from '../SkeletonBlock'

const ROW_KEYS = ['first', 'second', 'third']

export const CommentsSkeleton: React.FC = () => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <View
      style={styles.rows}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('common.loading')}
      aria-busy
    >
      {ROW_KEYS.map((rowKey) => (
        <View key={rowKey} style={styles.row}>
          <SkeletonBlock width={32} height={32} borderRadius={16} />
          <View style={styles.texts}>
            <SkeletonBlock width={120} height={12} />
            <SkeletonBlock width="90%" height={12} />
          </View>
        </View>
      ))}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    rows: {
      gap: theme.spacing.xxl,
      paddingHorizontal: theme.spacing.lg,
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
