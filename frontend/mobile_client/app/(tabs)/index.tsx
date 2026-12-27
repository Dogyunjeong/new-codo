import type { StepDetails } from '@base/shared-types'
import { useScrollToTop } from '@react-navigation/native'
import { useRouter } from 'expo-router'
import React, { useCallback, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FlatList, ListRenderItem, RefreshControl, StyleSheet, View } from 'react-native'
import { ScreenFrame } from '../../src/components/common/ScreenFrame'
import { getFeedBackgroundColor } from '../../src/components/feed/feedColors'
import { FeedStepCard } from '../../src/components/feed/FeedStepCard'
import { HomeFeedFooter } from '../../src/components/feed/HomeFeedFooter'
import { HomeFeedPlaceholder } from '../../src/components/feed/HomeFeedPlaceholder'
import { HomeFeedTabs } from '../../src/components/feed/HomeFeedTabs'
import { ShareBar } from '../../src/components/feed/ShareBar'
import { StepMenu } from '../../src/components/feed/StepMenu'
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

const getStepId = (step: StepDetails) => step.id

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
  const listRef = useRef<FlatList<StepDetails>>(null)

  // Pressing the Home tab again
  useScrollToTop(listRef)

  const scrollToTop = useCallback(
    () => listRef.current?.scrollToOffset({ offset: 0, animated: false }),
    [],
  )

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

  const renderStep = useCallback<ListRenderItem<StepDetails>>(
    ({ item: step }) => (
      <View ref={(view) => setStepView(step.id, view)} collapsable={false} style={styles.step}>
        <FeedStepCard step={step} stepActions={stepActions} onMorePress={setMenuStep} />
      </View>
    ),
    [setStepView, stepActions, styles],
  )

  return (
    <ScreenFrame edges={['top']}>
      <TabHeader title={t('common.appName')} />
      <FlatList
        ref={listRef}
        testID={testIds.feed.feedList}
        style={styles.list}
        data={feed.steps}
        keyExtractor={getStepId}
        renderItem={renderStep}
        ListHeaderComponent={
          <View style={styles.listHeader}>
            <ShareBar
              avatarUrl={user?.photoURL ?? undefined}
              userName={user?.displayName ?? user?.username}
              onAvatarPress={() => router.navigate('/profile')}
              onAddStepPress={showModal}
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
            onAddStepPress={showModal}
            onDiscoverPress={() => router.navigate('/discover')}
          />
        }
        ListFooterComponent={
          <HomeFeedFooter nextPageStatus={feed.nextPageStatus} onRetry={loadNextPage} />
        }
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
      backgroundColor: getFeedBackgroundColor(theme),
    },
    listHeader: {
      paddingBottom: theme.spacing.md,
    },
    step: {
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.xxl,
    },
  })
