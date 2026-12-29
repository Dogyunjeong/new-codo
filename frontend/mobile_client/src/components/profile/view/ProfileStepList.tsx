import { useScrollToTop } from '@react-navigation/native'
import React, { ReactElement, useRef, useState } from 'react'
import {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  RefreshControl,
  SectionList,
  StyleSheet,
  View,
} from 'react-native'
import type { StepDetails } from '@base/shared-types'
import { Theme } from '../../../constants/theme'
import { useTheme } from '../../../hooks/useTheme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { renderPullToRefreshScroll } from '../../common/renderPullToRefreshScroll'
import { profileViewTestIds } from './profileViewTestIds'

interface ProfileStepListProps {
  steps: StepDetails[]
  renderStep: (step: StepDetails) => ReactElement
  /** The intro and journeys, which scroll away */
  profileTop: ReactElement
  /** Gets a function to call before the list under a stuck heading is replaced. */
  renderStepsHeading: (showListStart: () => void) => ReactElement | null
  isStepsHeadingSticky: boolean
  /** Shown instead of steps when there are none */
  placeholder: ReactElement | null
  onRefresh: () => Promise<void>
}

/** One scroll for the whole profile, whose tabs can stick to the top. */
export const ProfileStepList: React.FC<ProfileStepListProps> = ({
  steps,
  renderStep,
  profileTop,
  renderStepsHeading,
  isStepsHeadingSticky,
  placeholder,
  onRefresh,
}) => {
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const listRef = useRef<SectionList<StepDetails>>(null)
  const scrollOffsetRef = useRef(0)
  const [profileTopHeight, setProfileTopHeight] = useState(0)
  const [listHeight, setListHeight] = useState(0)
  const [isRefreshing, setIsRefreshing] = useState(false)

  useScrollToTop(listRef)

  const handleScroll = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollOffsetRef.current = nativeEvent.contentOffset.y
  }

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await onRefresh()
    setIsRefreshing(false)
  }

  const showListStart = () => {
    const isHeadingStuck = scrollOffsetRef.current > profileTopHeight

    if (isHeadingStuck) {
      listRef.current?.getScrollResponder()?.scrollTo({ y: profileTopHeight, animated: false })
    }
  }

  // Keeps the tabs at the top when the next list is shorter than the screen.
  const minContentHeight = isStepsHeadingSticky ? profileTopHeight + listHeight : undefined

  return (
    <SectionList
      ref={listRef}
      testID={profileViewTestIds.list}
      sections={[{ data: steps }]}
      keyExtractor={(step) => step.id}
      renderItem={({ item }) => renderStep(item)}
      ListHeaderComponent={
        <View
          onLayout={({ nativeEvent }: LayoutChangeEvent) =>
            setProfileTopHeight(nativeEvent.layout.height)
          }
        >
          {profileTop}
        </View>
      }
      renderSectionHeader={() => renderStepsHeading(showListStart)}
      stickySectionHeadersEnabled={isStepsHeadingSticky}
      renderSectionFooter={() => (steps.length === 0 ? placeholder : null)}
      onLayout={({ nativeEvent }) => setListHeight(nativeEvent.layout.height)}
      onScroll={handleScroll}
      scrollEventThrottle={16}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.content, { minHeight: minContentHeight }]}
      renderScrollComponent={renderPullToRefreshScroll}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={handleRefresh}
          tintColor={theme.colors.primaryText}
          colors={[theme.colors.primary]}
          progressBackgroundColor={theme.colors.surface}
        />
      }
    />
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    content: {
      paddingBottom: theme.spacing.xxl,
    },
  })
