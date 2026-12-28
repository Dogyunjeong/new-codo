import type { StepDetails, StepStory } from '@base/shared-types'
import { useScrollToTop } from '@react-navigation/native'
import { useRouter } from 'expo-router'
import React, { useCallback, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FlatList, ListRenderItem, RefreshControl, StyleSheet, View } from 'react-native'
import { ScreenFrame } from '../../src/components/common/ScreenFrame'
import { HomeFeedFooter } from '../../src/components/feed/HomeFeedFooter'
import { HomeFeedPlaceholder } from '../../src/components/feed/HomeFeedPlaceholder'
import { HomeFeedTabs } from '../../src/components/feed/HomeFeedTabs'
import { StepMenu } from '../../src/components/feed/StepMenu'
import { HomeRelatedStepsSheet } from '../../src/components/home/HomeRelatedStepsSheet'
import { HomeStory } from '../../src/components/home/HomeStory'
import { HomeStoryBand } from '../../src/components/home/HomeStoryBand'
import { OwnJourneySection } from '../../src/components/home/OwnJourneySection'
import { TabHeader } from '../../src/components/navigation/TabHeader'
import { testIds } from '../../src/constants/testIds'
import { Theme } from '../../src/constants/theme'
import { useAddStepModal } from '../../src/contexts/AddStepModalContext'
import { useAuth } from '../../src/contexts/AuthContext'
import { HomeFeedId } from '../../src/hooks/feed/homeFeeds'
import { useFocusAfterBlock } from '../../src/hooks/feed/useFocusAfterBlock'
import { useHomeFeed } from '../../src/hooks/feed/useHomeFeed'
import { useOwnLine } from '../../src/hooks/feed/useOwnLine'
import { useRelatedSteps } from '../../src/hooks/feed/useRelatedSteps'
import { useStepActions } from '../../src/hooks/feed/useStepActions'
import { useStepCreated } from '../../src/hooks/feed/useStepCreated'
import { useTheme } from '../../src/hooks/useTheme'
import { useThemedStyles } from '../../src/hooks/useThemedStyles'

const getStoryId = (story: StepStory) => story.id

export default function HomeScreen() {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const router = useRouter()
  const { user } = useAuth()
  const { showModal } = useAddStepModal()
  const stepActions = useStepActions()
  const { ownLine, reloadOwnLine, refreshOwnLine } = useOwnLine()
  const { feed, selectFeed, reloadFeed, refreshFeed, loadNextPage } = useHomeFeed()
  const { openRelatedSteps, reloadRelatedSteps, closeRelatedSteps, ...relatedStepsState } =
    useRelatedSteps()
  const [menuStep, setMenuStep] = useState<StepDetails | null>(null)
  const { feedTabsRef, setStepView, moveFocusToNextStep } = useFocusAfterBlock(feed, menuStep)
  const listRef = useRef<FlatList<StepStory>>(null)
  const readerId = user?.userId
  const { openStep } = stepActions

  // Pressing the Home tab again
  useScrollToTop(listRef)

  const scrollToTop = useCallback(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false })
  }, [])

  const refreshHome = useCallback(() => {
    refreshOwnLine()
    refreshFeed()
  }, [refreshFeed, refreshOwnLine])

  const handleStepCreated = useCallback(() => {
    scrollToTop()
    refreshHome()
  }, [refreshHome, scrollToTop])

  useStepCreated(handleStepCreated)

  const handleFeedPress = (feedId: HomeFeedId) => {
    scrollToTop()

    if (feedId !== feed.feedId) {
      selectFeed(feedId)
    }
  }

  const handleEndReached = () => {
    // After a failure only the Try Again button loads more, or the list would keep trying.
    if (feed.nextPageStatus === 'idle') {
      loadNextPage()
    }
  }

  const handleAddStepPress = (journeyId?: string) => {
    showModal(journeyId ? { journeyId } : undefined)
  }

  // One person's step opens right away. More people need the list to choose from.
  const handleRelatedPeoplePress = useCallback(
    ({ id, outcome }: StepStory) => {
      if (outcome.peopleCount === 1 && outcome.latestStep) {
        openStep(outcome.latestStep.stepId)
        return
      }

      openRelatedSteps(id)
    },
    [openRelatedSteps, openStep],
  )

  const renderStory = useCallback<ListRenderItem<StepStory>>(
    ({ item: story }) => (
      <View ref={(view) => setStepView(story.id, view)} collapsable={false}>
        <HomeStory
          story={story}
          readerId={readerId}
          stepActions={stepActions}
          onMorePress={setMenuStep}
          onRelatedPeoplePress={handleRelatedPeoplePress}
        />
      </View>
    ),
    [handleRelatedPeoplePress, readerId, setStepView, stepActions],
  )

  return (
    <ScreenFrame edges={['top']}>
      <TabHeader title={t('common.appName')} />
      <FlatList
        ref={listRef}
        testID={testIds.feed.feedList}
        style={styles.list}
        data={feed.stories}
        keyExtractor={getStoryId}
        renderItem={renderStory}
        ItemSeparatorComponent={HomeStoryBand}
        ListHeaderComponent={
          <>
            <OwnJourneySection
              ownLine={ownLine}
              stepActions={stepActions}
              onStartJourneyPress={() => router.push('/journey-form')}
              onAddStepPress={handleAddStepPress}
              onRelatedPeoplePress={handleRelatedPeoplePress}
              onTryAgainPress={reloadOwnLine}
            />
            <View ref={feedTabsRef} collapsable={false}>
              <HomeFeedTabs selectedFeedId={feed.feedId} onFeedPress={handleFeedPress} />
            </View>
          </>
        }
        ListEmptyComponent={
          <HomeFeedPlaceholder
            feed={feed}
            onRetry={reloadFeed}
            onDiscoverPress={() => router.navigate('/discover')}
          />
        }
        ListFooterComponent={
          <HomeFeedFooter nextPageStatus={feed.nextPageStatus} onLoadMore={loadNextPage} />
        }
        refreshControl={
          <RefreshControl
            testID={testIds.feed.refreshControl}
            refreshing={feed.isRefreshing}
            onRefresh={refreshHome}
            tintColor={theme.colors.primaryText}
          />
        }
        onEndReached={handleEndReached}
        onEndReachedThreshold={1}
        showsVerticalScrollIndicator={false}
      />
      <StepMenu
        step={menuStep}
        onClose={() => setMenuStep(null)}
        onAuthorBlocked={moveFocusToNextStep}
      />
      <HomeRelatedStepsSheet
        {...relatedStepsState}
        onRetry={reloadRelatedSteps}
        onStepPress={openStep}
        onClose={closeRelatedSteps}
      />
    </ScreenFrame>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    list: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
  })
