import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { testIds } from '../../constants/testIds'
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
  const { t } = useTranslation()
  const RowSkeleton = ROW_SKELETONS[tab]

  return (
    <View
      testID={testIds.common.loadingIndicator}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('common.loading')}
      aria-busy
      style={styles.rows}
    >
      {ROW_NUMBERS.map((rowNumber) => (
        <RowSkeleton key={rowNumber} />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  rows: {
    paddingVertical: 8,
  },
})
