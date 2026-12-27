import type { StepDetails } from '@base/shared-types'
import React, { ReactElement } from 'react'
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Theme } from '../../../constants/theme'
import { useTheme } from '../../../hooks/useTheme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { StepTimelineCard } from '../../cards/StepTimelineCard'
import { journeyTestIds } from '../journeyTestIds'

interface JourneyTimelineListProps {
  /** Newest first */
  steps: StepDetails[]
  summaryHeader: ReactElement
  noStepsNotice: ReactElement
  isRefreshing: boolean
  onRefresh: () => void
  onStepPress: (step: StepDetails) => void
  onStepLikePress: (step: StepDetails) => void
  onStepMorePress: (step: StepDetails) => void
}

export const JourneyTimelineList: React.FC<JourneyTimelineListProps> = ({
  steps,
  summaryHeader,
  noStepsNotice,
  isRefreshing,
  onRefresh,
  onStepPress,
  onStepLikePress,
  onStepMorePress,
}) => {
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const insets = useSafeAreaInsets()

  return (
    <FlatList
      testID={journeyTestIds.detail.timeline}
      style={styles.list}
      contentContainerStyle={{ paddingBottom: insets.bottom + theme.spacing.lg }}
      data={steps}
      keyExtractor={(step) => step.id}
      renderItem={({ item: step }) => (
        <View style={styles.step}>
          <StepTimelineCard
            step={step}
            onPress={onStepPress}
            onPhotoPress={onStepPress}
            onCommentPress={onStepPress}
            onLikePress={onStepLikePress}
            onMorePress={onStepMorePress}
          />
        </View>
      )}
      ListHeaderComponent={summaryHeader}
      ListEmptyComponent={noStepsNotice}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          tintColor={theme.colors.secondaryText}
          colors={[theme.colors.primary]}
          progressBackgroundColor={theme.colors.surface}
        />
      }
    />
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    list: {
      flex: 1,
    },
    step: {
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.md,
    },
  })
