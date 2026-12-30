import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { StepCardSkeleton } from '../cards/StepCardSkeleton'
import { SkeletonLoadingArea } from '../common/SkeletonLoadingArea'

interface HomeFeedLoadingProps {
  skeletonsCount: number
  testID?: string
}

/** The shapes of the post cards that are on their way */
export const HomeFeedLoading: React.FC<HomeFeedLoadingProps> = ({ skeletonsCount, testID }) => {
  const styles = useThemedStyles(createStyles)

  return (
    <SkeletonLoadingArea testID={testID}>
      <View style={styles.cards}>
        {Array.from({ length: skeletonsCount }, (_, skeletonIndex) => (
          <StepCardSkeleton key={skeletonIndex} />
        ))}
      </View>
    </SkeletonLoadingArea>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    cards: {
      gap: theme.spacing.xxl,
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.xxl,
    },
  })
