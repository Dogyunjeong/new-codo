import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { feedTestIds } from '../feedTestIds'
import { SkeletonBlock } from '../SkeletonBlock'

export const StepDetailSkeleton: React.FC = () => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <View
      style={styles.skeleton}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('common.loading')}
      aria-busy
      testID={feedTestIds.stepDetail.loading}
    >
      <View style={styles.author}>
        <SkeletonBlock width={32} height={32} borderRadius={16} />
        <View style={styles.authorTexts}>
          <SkeletonBlock width={96} height={12} />
          <SkeletonBlock width={144} height={10} />
        </View>
      </View>
      <SkeletonBlock width="100%" height={12} style={styles.firstLine} />
      <SkeletonBlock width="80%" height={12} style={styles.secondLine} />
      <SkeletonBlock width="100%" height={192} style={styles.photo} />
      <SkeletonBlock width={200} height={24} borderRadius={12} style={styles.hashtags} />
      <SkeletonBlock width={280} height={12} style={styles.journey} />
      <SkeletonBlock width={200} height={16} style={styles.actions} />
      <SkeletonBlock width="100%" height={88} style={styles.quote} />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    skeleton: {
      flex: 1,
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.sm,
      overflow: 'hidden',
    },
    author: {
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    authorTexts: {
      gap: theme.spacing.sm,
    },
    firstLine: {
      marginTop: theme.spacing.sm,
    },
    secondLine: {
      marginTop: theme.spacing.sm,
    },
    photo: {
      marginTop: theme.spacing.lg,
    },
    hashtags: {
      marginTop: theme.spacing.md,
    },
    journey: {
      marginTop: theme.spacing.xl,
    },
    actions: {
      marginTop: theme.spacing.xxxl,
    },
    quote: {
      marginTop: theme.spacing.xl,
    },
  })
