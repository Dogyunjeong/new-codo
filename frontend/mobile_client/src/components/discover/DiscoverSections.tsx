import { useScrollToTop } from '@react-navigation/native'
import React, { ReactElement, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { FlatList, RefreshControlProps } from 'react-native'
import type { DiscoverContent } from '../../hooks/discover/loadDiscoverContent'
import { useBlockedUserIds } from '../../hooks/discover/useBlockedUserIds'
import { useCategorySteps } from '../../hooks/discover/useCategorySteps'
import { useOpenDiscoverItem } from '../../hooks/discover/useOpenDiscoverItem'
import { withoutBlockedPeople } from '../../hooks/discover/withoutBlockedPeople'
import { renderPullToRefreshScroll } from '../common/renderPullToRefreshScroll'
import { CommunityCardRow } from '../communities/CommunityCardRow'
import { DiscoverEmptyState } from './DiscoverEmptyState'
import { DiscoverSectionTitle } from './DiscoverSectionTitle'
import { discoverTestIds } from './discoverTestIds'
import type { CategoryFilter } from './discoverTypes'
import { JourneysToExplore } from './JourneysToExplore'
import { MoreStepsFooter } from './MoreStepsFooter'
import { PeopleToFollow } from './PeopleToFollow'
import { StepDivider } from './StepDivider'
import { StepRow } from './StepRow'

interface DiscoverSectionsProps {
  category: CategoryFilter
  content: DiscoverContent
  refreshControl: ReactElement<RefreshControlProps>
}

/** The sections in one list. A section with nothing in it is left out. */
export const DiscoverSections: React.FC<DiscoverSectionsProps> = ({
  category,
  content,
  refreshControl,
}) => {
  const { t } = useTranslation()
  const listRef = useRef<FlatList>(null)
  const { openStep } = useOpenDiscoverItem()
  const blockedUserIds = useBlockedUserIds()
  const {
    steps: loadedSteps,
    moreStepsStatus,
    loadMoreAtListEnd,
    retryLoadingMore,
  } = useCategorySteps(category, content)
  const { journeys, people, steps } = useMemo(
    () => withoutBlockedPeople({ ...content, steps: loadedSteps }, blockedUserIds),
    [blockedUserIds, content, loadedSteps],
  )
  const hasCommunities = category === 'all'
  const hasJourneys = journeys.length > 0
  const hasPeople = people.length > 0
  // Only possible after blocking everyone who was in the loaded content.
  const isEverythingHidden = !hasJourneys && !hasPeople && steps.length === 0
  const stepsTitle =
    category === 'all' ? t('discover.sections.popularSteps') : t('discover.sections.recentSteps')

  useScrollToTop(listRef)

  return (
    <FlatList
      ref={listRef}
      testID={discoverTestIds.content}
      data={steps}
      keyExtractor={(step) => step.id}
      renderItem={({ item: step }) => (
        <StepRow
          testID={discoverTestIds.step(step.id)}
          step={step}
          onPress={() => openStep(step.id)}
        />
      )}
      ItemSeparatorComponent={StepDivider}
      ListHeaderComponent={
        <>
          {hasCommunities && <CommunityCardRow />}
          {hasJourneys && <JourneysToExplore journeys={journeys} hasBandAbove={hasCommunities} />}
          {hasPeople && (
            <PeopleToFollow loadedPeople={people} hasBandAbove={hasCommunities || hasJourneys} />
          )}
          {steps.length > 0 && (
            <DiscoverSectionTitle
              title={stepsTitle}
              hasBandAbove={hasCommunities || hasJourneys || hasPeople}
            />
          )}
        </>
      }
      ListEmptyComponent={isEverythingHidden ? <DiscoverEmptyState category={category} /> : null}
      ListFooterComponent={<MoreStepsFooter status={moreStepsStatus} onRetry={retryLoadingMore} />}
      onEndReached={loadMoreAtListEnd}
      renderScrollComponent={renderPullToRefreshScroll}
      refreshControl={refreshControl}
    />
  )
}
