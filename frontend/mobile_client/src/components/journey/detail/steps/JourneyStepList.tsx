import React, { type ReactElement, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { FlatList, type ListRenderItemInfo, RefreshControl, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { Theme } from '../../../../constants/theme'
import { useTheme } from '../../../../hooks/useTheme'
import { useThemedStyles } from '../../../../hooks/useThemedStyles'
import { getCardListBackgroundColor } from '../../../cards/cardColors'
import { renderPullToRefreshScroll } from '../../../common/renderPullToRefreshScroll'
import type { JourneyStepRow } from './journeyStepRowTypes'
import { type JourneyStepRowActions, JourneyStepRowView } from './JourneyStepRowView'
import { journeyStepsTestIds } from './journeyStepsTestIds'
import { useScrollToJustAddedStep } from './useScrollToJustAddedStep'

interface JourneyStepListProps {
  rows: JourneyStepRow[]
  isOwnJourney: boolean
  viewerId?: string
  /** Must be stable, so the cards don't render again. */
  rowActions: JourneyStepRowActions
  /** The list scrolls to this step once. */
  justAddedStepId: string | null
  aboveSteps: ReactElement
  /** Left out, it takes no space below the last step. */
  belowSteps?: ReactElement
  /** Shown in place of the rows of a journey without steps */
  noSteps: ReactElement
  isRefreshing: boolean
  onRefresh: () => void
}

/** The scrolling page of a journey: its rows, and what stands above and below them. */
export const JourneyStepList: React.FC<JourneyStepListProps> = ({
  rows,
  isOwnJourney,
  viewerId,
  rowActions,
  justAddedStepId,
  aboveSteps,
  belowSteps,
  noSteps,
  isRefreshing,
  onRefresh,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const insets = useSafeAreaInsets()
  const { listRef, handleScrollToIndexFailed } = useScrollToJustAddedStep(rows, justAddedStepId)

  const renderRow = useCallback(
    ({ item }: ListRenderItemInfo<JourneyStepRow>) => (
      <JourneyStepRowView
        row={item}
        isOwnJourney={isOwnJourney}
        viewerId={viewerId}
        actions={rowActions}
      />
    ),
    [isOwnJourney, viewerId, rowActions],
  )

  return (
    <FlatList
      ref={listRef}
      testID={journeyStepsTestIds.list}
      accessibilityLabel={t('journey.steps.listLabel')}
      style={styles.list}
      contentContainerStyle={[styles.cards, { paddingBottom: insets.bottom + theme.spacing.xxl }]}
      data={rows}
      keyExtractor={(row) => row.key}
      renderItem={renderRow}
      ItemSeparatorComponent={CardGap}
      ListHeaderComponent={aboveSteps}
      ListHeaderComponentStyle={styles.aboveSteps}
      ListFooterComponentStyle={styles.belowSteps}
      ListEmptyComponent={noSteps}
      ListFooterComponent={belowSteps}
      onScrollToIndexFailed={handleScrollToIndexFailed}
      showsVerticalScrollIndicator={false}
      renderScrollComponent={renderPullToRefreshScroll}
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

const CardGap: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return <View style={styles.gap} />
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    list: {
      flex: 1,
      backgroundColor: getCardListBackgroundColor(theme),
    },
    cards: {
      paddingTop: theme.spacing.lg,
      paddingHorizontal: theme.spacing.lg,
    },
    aboveSteps: {
      paddingBottom: theme.spacing.xxl,
    },
    belowSteps: {
      paddingTop: theme.spacing.xxl,
    },
    gap: {
      height: theme.spacing.xxl,
    },
  })
