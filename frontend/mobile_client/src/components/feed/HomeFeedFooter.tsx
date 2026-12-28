import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { HomeFeedState } from '../../hooks/feed/homeFeedState'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Button } from '../common/Button'
import { HomeStoryBand } from '../home/HomeStoryBand'
import { FeedLoading } from './FeedLoading'
import { feedTestIds } from './feedTestIds'

interface HomeFeedFooterProps {
  nextPageStatus: HomeFeedState['nextPageStatus']
  onLoadMore: () => void
}

/** The end of the list, while the next page loads or when it waits for the reader. */
export const HomeFeedFooter: React.FC<HomeFeedFooterProps> = ({ nextPageStatus, onLoadMore }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  switch (nextPageStatus) {
    case 'loading':
      return (
        <>
          <HomeStoryBand />
          <FeedLoading skeletonsCount={1} />
        </>
      )
    case 'paused':
      return (
        <View style={styles.button}>
          <Button
            testID={feedTestIds.home.loadMoreButton}
            title={t('feed.loadMore')}
            variant="outline"
            onPress={onLoadMore}
          />
        </View>
      )
    case 'failed':
      return (
        <View style={styles.button}>
          <Button
            testID={feedTestIds.home.loadMoreAgainButton}
            title={t('feed.loadMoreAgain')}
            variant="outline"
            onPress={onLoadMore}
          />
        </View>
      )
    default:
      return null
  }
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    button: {
      alignItems: 'center',
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.xl,
    },
  })
