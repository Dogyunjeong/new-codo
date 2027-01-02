import type { StepPage } from '@base/shared-types'
import React, { ReactElement, useCallback } from 'react'
import { FlatList, RefreshControl } from 'react-native'
import { useStepFeed } from '../../hooks/communities/useStepFeed'
import { useOpenDiscoverItem } from '../../hooks/discover/useOpenDiscoverItem'
import { useTheme } from '../../hooks/useTheme'
import { ErrorState } from '../common/ErrorState'
import { renderPullToRefreshScroll } from '../common/renderPullToRefreshScroll'
import { useToast } from '../common/Toast'
import { DiscoverSectionTitle } from '../discover/DiscoverSectionTitle'
import { MoreStepsFooter } from '../discover/MoreStepsFooter'
import { PoliteAnnouncement } from '../discover/PoliteAnnouncement'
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
  /** What screen readers hear once the steps are there, or once there turn out to be none. */
  announcements?: { loaded: string; empty: string }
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
  announcements,
  getStepTestID,
  testID,
}) => {
  const theme = useTheme()
  const { showToast } = useToast()
  const { openStep } = useOpenDiscoverItem()

  const handleRefreshFailed = useCallback(
    () => showToast({ message: refreshFailedMessage, variant: 'error' }),
    [refreshFailedMessage, showToast],
  )

  const {
    content,
    steps,
    moreStepsStatus,
    isRefreshing,
    refresh,
    retry,
    loadMoreAtListEnd,
    retryLoadingMore,
  } = useStepFeed({ loadPage, onRefreshFailed: handleRefreshFailed })

  const renderWithoutSteps = () => {
    switch (content) {
      case 'loading':
        return <StepFeedSkeleton />
      case 'failed':
        return <ErrorState title={errorTitle} onRetry={retry} />
      case 'empty':
        return emptyState
      case 'stopped':
      case 'steps':
        // The footer has the button to try again.
        return null
    }
  }

  const getAnnouncement = () => {
    switch (content) {
      case 'steps':
        return announcements?.loaded ?? ''
      case 'empty':
        return announcements?.empty ?? ''
      default:
        return ''
    }
  }

  // One list for every state, always with its refresh control, so that the header never remounts.
  return (
    <>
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
            {(content === 'loading' || content === 'steps') && (
              <DiscoverSectionTitle title={stepsTitle} hasBandAbove />
            )}
          </>
        }
        ListEmptyComponent={renderWithoutSteps()}
        ListFooterComponent={
          <MoreStepsFooter
            // The skeleton already shows that a list without steps is loading.
            status={content === 'loading' ? 'idle' : moreStepsStatus}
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
      <PoliteAnnouncement message={getAnnouncement()} />
    </>
  )
}
