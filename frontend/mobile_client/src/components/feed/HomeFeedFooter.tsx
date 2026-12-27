import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { HomeFeedState } from '../../hooks/feed/homeFeedState'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Button } from '../common/Button'
import { FeedLoading } from './FeedLoading'
import { feedTestIds } from './feedTestIds'

interface HomeFeedFooterProps {
  nextPageStatus: HomeFeedState['nextPageStatus']
  onRetry: () => void
}

/** The end of the list, while the next page loads or after it failed. */
export const HomeFeedFooter: React.FC<HomeFeedFooterProps> = ({ nextPageStatus, onRetry }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  switch (nextPageStatus) {
    case 'loading':
      return <FeedLoading skeletonsCount={1} />
    case 'failed':
      return (
        <View style={styles.retry}>
          <Button
            testID={feedTestIds.home.loadMoreAgainButton}
            title={t('feed.loadMoreAgain')}
            variant="outline"
            onPress={onRetry}
          />
        </View>
      )
    default:
      return null
  }
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    retry: {
      alignItems: 'center',
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.xxl,
    },
  })
