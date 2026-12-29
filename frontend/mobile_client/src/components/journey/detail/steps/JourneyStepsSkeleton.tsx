import React from 'react'
import { StyleSheet, View } from 'react-native'
import type { Theme } from '../../../../constants/theme'
import { useThemedStyles } from '../../../../hooks/useThemedStyles'
import { getCardListBackgroundColor } from '../../../cards/cardColors'
import { PostCard } from '../../../cards/PostCard'
import { StepCardSkeleton } from '../../../cards/StepCardSkeleton'
import { SkeletonBlock } from '../../../common/SkeletonBlock'
import { SkeletonLoadingArea } from '../../../common/SkeletonLoadingArea'
import { journeyStepsTestIds } from './journeyStepsTestIds'

/** The journey's own card and two steps while the journey loads */
export const JourneyStepsSkeleton: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return (
    <SkeletonLoadingArea testID={journeyStepsTestIds.skeleton} style={styles.cards}>
      <PostCard>
        <View style={styles.lines}>
          <SkeletonBlock width={200} height={20} />
          <SkeletonBlock width={160} height={12} />
          <SkeletonBlock width="100%" height={12} />
        </View>
      </PostCard>
      <StepCardSkeleton />
      <StepCardSkeleton />
    </SkeletonLoadingArea>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    cards: {
      flex: 1,
      gap: theme.spacing.xxl,
      padding: theme.spacing.lg,
      overflow: 'hidden',
      backgroundColor: getCardListBackgroundColor(theme),
    },
    lines: {
      gap: theme.spacing.sm,
    },
  })
