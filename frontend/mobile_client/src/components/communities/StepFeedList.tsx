import type { StepPage } from '@base/shared-types'
import React, { ReactElement, useCallback, useMemo } from 'react'
import { FlatList, RefreshControl } from 'react-native'
import { useStepFeed } from '../../hooks/communities/useStepFeed'
import { useBlockedUserIds } from '../../hooks/discover/useBlockedUserIds'
import { useOpenDiscoverItem } from '../../hooks/discover/useOpenDiscoverItem'
import { useTheme } from '../../hooks/useTheme'
import { ErrorState } from '../common/ErrorState'
import { renderPullToRefreshScroll } from '../common/renderPullToRefreshScroll'
import { useToast } from '../common/Toast'
import { DiscoverSectionTitle } from '../discover/DiscoverSectionTitle'
import { MoreStepsFooter } from '../discover/MoreStepsFooter'
import { StepDivider } from '../discover/StepDivider'
import { StepRow } from '../discover/StepRow'
import { StepFeedSkeleton } from './StepFeedSkeleton'

interface StepFeedListProps {
  /** Must be stable. Another function means another list, which starts over. */
  loadPage: (cursor?: string) => Promise<StepPage>
  /** Stays above the steps while they load, and when there are none. */
  header: ReactElement
  stepsTitle: string
  emptyState: ReactElement
  errorTitle: string
  refreshFailedMessage: string
  getStepTestID: (stepId: string) => string
  testID: string
}

/** The newest steps of a community or partner app, below what the screen tells about it. */
export const StepFeedList: React.FC<StepFeedListProps> = ({
  loadPage,
  header,
  stepsTitle,
  emptyState,
  errorTitle,
  refreshFailedMessage,
  getStepTestID,
  testID,
}) => {
  const theme = useTheme()
  const { showToast } = useToast()
  const { openStep } = useOpenDiscoverItem()
  const blockedUserIds = useBlockedUserIds()

  const handleRefreshFailed = useCallback(
    () => showToast({ message: refreshFailedMessage, variant: 'error' }),
    [refreshFailedMessage, showToast],
  )

  const { state, isRefreshing, refresh, retry, loadMoreAtListEnd, retryLoadingMore } = useStepFeed({
    loadPage,
    onRefreshFailed: handleRefreshFailed,
  })

  const steps = useMemo(() => {
    if (state.status !== 'loaded') {
      return []
    }

    return state.page.steps.filter(({ author }) => !blockedUserIds.has(author.userId))
  }, [blockedUserIds, state])

  const renderWithoutSteps = () => {
    switch (state.status) {
      case 'loading':
        return <StepFeedSkeleton />
      case 'failed':
        return <ErrorState title={errorTitle} onRetry={retry} />
      case 'loaded':
        return emptyState
    }
  }

  // One list for every state, always with its refresh control, so that the header never remounts.
  return (
    <FlatList
      testID={testID}
      data={steps}
      keyExtractor={(step) => step.id}
      renderItem={({ item: step }) => (
        <StepRow testID={getStepTestID(step.id)} step={step} onPress={() => openStep(step.id)} />
      )}
      ItemSeparatorComponent={StepDivider}
      ListHeaderComponent={
        <>
          {header}
          {(state.status === 'loading' || steps.length > 0) && (
            <DiscoverSectionTitle title={stepsTitle} hasBandAbove />
          )}
        </>
      }
      ListEmptyComponent={renderWithoutSteps()}
      ListFooterComponent={
        <MoreStepsFooter
          status={state.status === 'loaded' ? state.moreStepsStatus : 'idle'}
          onRetry={retryLoadingMore}
        />
      }
      onEndReached={loadMoreAtListEnd}
      renderScrollComponent={renderPullToRefreshScroll}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={refresh}
          tintColor={theme.colors.secondaryText}
          colors={[theme.colors.primaryText]}
          progressBackgroundColor={theme.colors.surface}
        />
      }
    />
  )
}
