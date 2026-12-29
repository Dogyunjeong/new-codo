import type { StepDetails, StepStory } from '@base/shared-types'
import { useScrollToTop } from '@react-navigation/native'
import { useRouter } from 'expo-router'
import React, { useCallback, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FlatList, ListRenderItem, RefreshControl, StyleSheet, View } from 'react-native'
import { getCardListBackgroundColor } from '../../src/components/cards/cardColors'
import { renderPullToRefreshScroll } from '../../src/components/common/renderPullToRefreshScroll'
import { ScreenFrame } from '../../src/components/common/ScreenFrame'
import { HomeFeedFooter } from '../../src/components/feed/HomeFeedFooter'
import { HomeFeedPlaceholder } from '../../src/components/feed/HomeFeedPlaceholder'
import { HomeFeedTabs } from '../../src/components/feed/HomeFeedTabs'
import { StepMenu } from '../../src/components/feed/StepMenu'
import { HomeStepCard } from '../../src/components/home/HomeStepCard'
import { ShareBar } from '../../src/components/home/ShareBar'
import { TabHeader } from '../../src/components/navigation/TabHeader'
import { testIds } from '../../src/constants/testIds'
import { Theme } from '../../src/constants/theme'
import { useAddStepModal } from '../../src/contexts/AddStepModalContext'
import { useAuth } from '../../src/contexts/AuthContext'
import { HomeFeedId } from '../../src/hooks/feed/homeFeeds'
import { useFocusAfterBlock } from '../../src/hooks/feed/useFocusAfterBlock'
import { useHomeFeed } from '../../src/hooks/feed/useHomeFeed'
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
  const { feed, selectFeed, reloadFeed, refreshFeed, loadNextPage } = useHomeFeed()
  const [menuStep, setMenuStep] = useState<StepDetails | null>(null)
  const { feedTabsRef, setStepView, moveFocusToNextStep } = useFocusAfterBlock(feed, menuStep)
  const readerId = user?.userId
  const listRef = useRef<FlatList<StepStory>>(null)

  // Pressing the Home tab again
  useScrollToTop(listRef)

  const scrollToTop = useCallback(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false })
  }, [])

  const handleStepCreated = useCallback(() => {
    scrollToTop()
    refreshFeed()
  }, [refreshFeed, scrollToTop])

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

  const renderStory = useCallback<ListRenderItem<StepStory>>(
    ({ item: story }) => (
      <View ref={(view) => setStepView(story.id, view)} collapsable={false} style={styles.card}>
        <HomeStepCard
          story={story}
          isOwnStep={story.author.userId === readerId}
          stepActions={stepActions}
          onMorePress={setMenuStep}
        />
      </View>
    ),
    [readerId, setStepView, stepActions, styles],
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
        ListHeaderComponent={
          <View style={styles.listHeader}>
            <ShareBar
              avatarUrl={user?.photoURL ?? undefined}
              userName={user?.displayName ?? user?.username}
              onAvatarPress={() => router.navigate('/profile')}
              onAddStepPress={() => showModal()}
            />
            <View ref={feedTabsRef} collapsable={false}>
              <HomeFeedTabs selectedFeedId={feed.feedId} onFeedPress={handleFeedPress} />
            </View>
          </View>
        }
        ListEmptyComponent={
          <HomeFeedPlaceholder
            feed={feed}
            onRetry={reloadFeed}
            onDiscoverPress={() => router.navigate('/discover')}
            onAddStepPress={() => showModal()}
          />
        }
        ListFooterComponent={
          <HomeFeedFooter nextPageStatus={feed.nextPageStatus} onLoadMore={loadNextPage} />
        }
        renderScrollComponent={renderPullToRefreshScroll}
        refreshControl={
          <RefreshControl
            testID={testIds.feed.refreshControl}
            refreshing={feed.isRefreshing}
            onRefresh={refreshFeed}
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
    </ScreenFrame>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    list: {
      flex: 1,
      backgroundColor: getCardListBackgroundColor(theme),
    },
    listHeader: {
      paddingBottom: theme.spacing.md,
    },
    card: {
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.xxl,
    },
  })
