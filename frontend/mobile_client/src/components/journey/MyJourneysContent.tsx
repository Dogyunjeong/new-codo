import React from 'react'
import { useTranslation } from 'react-i18next'
import { FlatList, RefreshControl, ScrollView } from 'react-native'
import { MyJourneysState } from '../../hooks/journey/useMyJourneys'
import { useTheme } from '../../hooks/useTheme'
import { ErrorState } from '../common/ErrorState'
import { SectionBand } from '../common/SectionBand'
import { MyJourneySection, MyJourneySectionActions } from './MyJourneySection'
import { MyJourneysEmptyState } from './MyJourneysEmptyState'
import { MyJourneySkeletonList } from './MyJourneySkeletonList'
import { myJourneysTestIds } from './myJourneysTestIds'

interface MyJourneysContentProps extends MyJourneySectionActions {
  myJourneys: MyJourneysState
  onNewJourneyPress: () => void
}

/** The part of the My Journeys tab below its header. */
export const MyJourneysContent: React.FC<MyJourneysContentProps> = ({
  myJourneys,
  onNewJourneyPress,
  onJourneyPress,
  onAddStepPress,
  onAnswerPress,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const { journeys, hasLoadFailed, isRefreshing, refresh, retry } = myJourneys

  if (hasLoadFailed) {
    return (
      <ScrollView>
        <ErrorState
          testID={myJourneysTestIds.error}
          title={t('journey.myJourneys.loadError')}
          onRetry={retry}
        />
      </ScrollView>
    )
  }

  if (!journeys) {
    return <MyJourneySkeletonList />
  }

  return (
    <FlatList
      data={journeys}
      keyExtractor={(journey) => journey.id}
      renderItem={({ item }) => (
        <MyJourneySection
          journey={item}
          onJourneyPress={onJourneyPress}
          onAddStepPress={onAddStepPress}
          onAnswerPress={onAnswerPress}
        />
      )}
      ItemSeparatorComponent={SectionBand}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={refresh}
          tintColor={theme.colors.secondaryText}
          colors={[theme.colors.primary]}
          progressBackgroundColor={theme.colors.surface}
        />
      }
      ListEmptyComponent={<MyJourneysEmptyState onNewJourneyPress={onNewJourneyPress} />}
    />
  )
}
