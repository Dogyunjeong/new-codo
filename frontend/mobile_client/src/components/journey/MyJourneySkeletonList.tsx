import React from 'react'
import { StyleSheet } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getCardListBackgroundColor } from '../cards/cardColors'
import { StepCardSkeleton } from '../cards/StepCardSkeleton'
import { SkeletonLoadingArea } from '../common/SkeletonLoadingArea'
import { myJourneysTestIds } from './myJourneysTestIds'

export const MyJourneySkeletonList: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return (
    <SkeletonLoadingArea testID={myJourneysTestIds.loading} style={styles.list}>
      <StepCardSkeleton />
      <StepCardSkeleton />
    </SkeletonLoadingArea>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    list: {
      flex: 1,
      gap: theme.spacing.xxl,
      padding: theme.spacing.lg,
      overflow: 'hidden',
      backgroundColor: getCardListBackgroundColor(theme),
    },
  })
