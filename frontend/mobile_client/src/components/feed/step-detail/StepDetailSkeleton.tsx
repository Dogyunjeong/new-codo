import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { getCardListBackgroundColor } from '../../cards/cardColors'
import { StepCardSkeleton } from '../../cards/StepCardSkeleton'
import { SkeletonLoadingArea } from '../../common/SkeletonLoadingArea'
import { feedTestIds } from '../feedTestIds'

/** The shape of a loading step, on the page that its card will stand on. */
export const StepDetailSkeleton: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.page}>
      <SkeletonLoadingArea testID={feedTestIds.stepDetail.loading}>
        <StepCardSkeleton />
      </SkeletonLoadingArea>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    page: {
      flex: 1,
      padding: theme.spacing.lg,
      backgroundColor: getCardListBackgroundColor(theme),
      overflow: 'hidden',
    },
  })
