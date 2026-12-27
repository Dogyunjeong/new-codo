import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { StepCardSkeleton } from './StepCardSkeleton'

interface FeedLoadingProps {
  skeletonsCount: number
  testID?: string
}

/** Skeleton cards that screen readers hear as one "Loading". */
export const FeedLoading: React.FC<FeedLoadingProps> = ({ skeletonsCount, testID }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <View
      testID={testID}
      accessible
      role="status"
      aria-busy
      aria-label={t('common.loading')}
      style={styles.skeletons}
    >
      {Array.from({ length: skeletonsCount }, (_, skeletonIndex) => (
        <StepCardSkeleton key={skeletonIndex} />
      ))}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    skeletons: {
      gap: theme.spacing.xxl,
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.xxl,
    },
  })
