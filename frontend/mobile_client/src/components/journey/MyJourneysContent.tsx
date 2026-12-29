import React from 'react'
import { useTranslation } from 'react-i18next'
import { FlatList, RefreshControl, ScrollView, StyleSheet } from 'react-native'
import { Theme } from '../../constants/theme'
import { MyJourneysState } from '../../hooks/journey/useMyJourneys'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getCardListBackgroundColor } from '../cards/cardColors'
import { ErrorState } from '../common/ErrorState'
import { renderPullToRefreshScroll } from '../common/renderPullToRefreshScroll'
import { MyJourneyCard, MyJourneyCardActions } from './MyJourneyCard'
import { MyJourneysEmptyState } from './MyJourneysEmptyState'
import { MyJourneySkeletonList } from './MyJourneySkeletonList'
import { myJourneysTestIds } from './myJourneysTestIds'

interface MyJourneysContentProps extends MyJourneyCardActions {
  myJourneys: MyJourneysState
  onNewJourneyPress: () => void
}

/** The part of the My Journeys tab below its header. */
export const MyJourneysContent: React.FC<MyJourneysContentProps> = ({
  myJourneys,
  onNewJourneyPress,
  onJourneyPress,
  onAddStepPress,
  onStepPress,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const { journeys, hasLoadFailed, isRefreshing, refresh, retry } = myJourneys

  if (hasLoadFailed) {
    return (
      <ScrollView style={styles.list}>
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
        <MyJourneyCard
          journey={item}
          onJourneyPress={onJourneyPress}
          onAddStepPress={onAddStepPress}
          onStepPress={onStepPress}
        />
      )}
      style={styles.list}
      contentContainerStyle={styles.cards}
      showsVerticalScrollIndicator={false}
      renderScrollComponent={renderPullToRefreshScroll}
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

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    list: {
      flex: 1,
      backgroundColor: getCardListBackgroundColor(theme),
    },
    cards: {
      gap: theme.spacing.xxl,
      paddingTop: theme.spacing.lg,
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.xxl,
    },
  })
