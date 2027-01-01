import React from 'react'
import { StyleSheet } from 'react-native'
import { testIds } from '../../constants/testIds'
import { SkeletonLoadingArea } from '../common/SkeletonLoadingArea'
import type { SearchTab } from './discoverTypes'
import { JourneyRowSkeleton } from './JourneyRowSkeleton'
import { PersonRowSkeleton } from './PersonRowSkeleton'
import { StepRowSkeleton } from './StepRowSkeleton'

interface SearchLoadingViewProps {
  tab: SearchTab
}

const ROW_SKELETONS: Record<SearchTab, React.FC> = {
  journeys: JourneyRowSkeleton,
  people: PersonRowSkeleton,
  steps: StepRowSkeleton,
}

const ROW_NUMBERS = [1, 2, 3, 4, 5]

export const SearchLoadingView: React.FC<SearchLoadingViewProps> = ({ tab }) => {
  const RowSkeleton = ROW_SKELETONS[tab]

  return (
    <SkeletonLoadingArea testID={testIds.common.loadingIndicator} style={styles.rows}>
      {ROW_NUMBERS.map((rowNumber) => (
        <RowSkeleton key={rowNumber} />
      ))}
    </SkeletonLoadingArea>
  )
}

const styles = StyleSheet.create({
  rows: {
    paddingVertical: 8,
  },
})
