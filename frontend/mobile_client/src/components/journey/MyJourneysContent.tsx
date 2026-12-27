import React from 'react'
import { useTranslation } from 'react-i18next'
import { FlatList, RefreshControl, ScrollView, StyleSheet } from 'react-native'
import { Theme } from '../../constants/theme'
import { MyJourneysState } from '../../hooks/journey/useMyJourneys'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { EmptyState } from '../common/EmptyState'
import { ErrorState } from '../common/ErrorState'
import { journeyTestIds } from './journeyTestIds'
import { MyJourneyCard } from './MyJourneyCard'
import { MyJourneySkeletonList } from './MyJourneySkeletonList'

interface MyJourneysContentProps {
  myJourneys: MyJourneysState
  onJourneyPress: (journeyId: string) => void
  onNewJourneyPress: () => void
}

/** The part of the My Journey tab below its header. */
export const MyJourneysContent: React.FC<MyJourneysContentProps> = ({
  myJourneys,
  onJourneyPress,
  onNewJourneyPress,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const { journeys, hasLoadFailed, isRefreshing, refresh, retry } = myJourneys

  if (hasLoadFailed) {
    return (
      <ScrollView>
        <ErrorState
          testID={journeyTestIds.myJourneys.error}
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
      renderItem={({ item }) => <MyJourneyCard journey={item} onPress={onJourneyPress} />}
      contentContainerStyle={journeys.length > 0 && styles.list}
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
      ListEmptyComponent={
        <EmptyState
          testID={journeyTestIds.myJourneys.empty}
          iconName="map"
          title={t('journey.myJourneys.empty.title')}
          message={t('journey.myJourneys.empty.message')}
          actionLabel={t('journey.myJourneys.newJourney')}
          onActionPress={onNewJourneyPress}
        />
      }
    />
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    list: {
      gap: theme.spacing.lg,
      padding: theme.spacing.lg,
    },
  })
