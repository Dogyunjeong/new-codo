import React from 'react'
import { useTranslation } from 'react-i18next'
import { RefreshControl, ScrollView } from 'react-native'
import type { DiscoverState } from '../../hooks/discover/useDiscoverContent'
import { useTheme } from '../../hooks/useTheme'
import { ErrorState } from '../common/ErrorState'
import { SectionBand } from '../common/SectionBand'
import { CommunityCardRow } from '../communities/CommunityCardRow'
import { DiscoverEmptyState } from './DiscoverEmptyState'
import { DiscoverSections } from './DiscoverSections'
import { DiscoverSkeleton } from './DiscoverSkeleton'
import type { CategoryFilter } from './discoverTypes'
import { isDiscoverContentEmpty } from './isDiscoverContentEmpty'

interface DiscoverContentViewProps {
  category: CategoryFilter
  state: DiscoverState
  isRefreshing: boolean
  onRefresh: () => void
  onRetry: () => void
}

export const DiscoverContentView: React.FC<DiscoverContentViewProps> = ({
  category,
  state,
  isRefreshing,
  onRefresh,
  onRetry,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  // Needs no loading, so it is there in every state.
  const communities = category === 'all' && <CommunityCardRow />

  if (state.status === 'loading') {
    return (
      <>
        {communities}
        {communities && <SectionBand />}
        <DiscoverSkeleton />
      </>
    )
  }

  if (state.status === 'failed') {
    return (
      <ScrollView>
        {communities}
        <ErrorState title={t('discover.errorTitle')} onRetry={onRetry} />
      </ScrollView>
    )
  }

  const refreshControl = (
    <RefreshControl
      refreshing={isRefreshing}
      onRefresh={onRefresh}
      tintColor={theme.colors.secondaryText}
      colors={[theme.colors.primaryText]}
      progressBackgroundColor={theme.colors.surface}
    />
  )

  if (isDiscoverContentEmpty(state.content)) {
    return (
      <ScrollView refreshControl={refreshControl}>
        {communities}
        <DiscoverEmptyState category={category} />
      </ScrollView>
    )
  }

  return (
    <DiscoverSections category={category} content={state.content} refreshControl={refreshControl} />
  )
}
