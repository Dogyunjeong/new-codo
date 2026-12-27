import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { SkeletonBlock } from '../common/SkeletonBlock'
import { SkeletonLoadingArea } from '../common/SkeletonLoadingArea'
import { journeyTestIds } from './journeyTestIds'
import { createMyJourneyCardStyles, MY_JOURNEY_COVER_HEIGHT } from './myJourneyCardStyles'

const SKELETON_CARD_KEYS = ['first', 'second', 'third']

export const MyJourneySkeletonList: React.FC = () => {
  const cardStyles = useThemedStyles(createMyJourneyCardStyles)
  const styles = useThemedStyles(createStyles)

  return (
    <SkeletonLoadingArea testID={journeyTestIds.myJourneys.loading} style={styles.list}>
      {SKELETON_CARD_KEYS.map((key) => (
        <View key={key} style={cardStyles.card}>
          <SkeletonBlock width="100%" height={MY_JOURNEY_COVER_HEIGHT} radius="none" />
          <View style={cardStyles.body}>
            <SkeletonBlock width="60%" height={20} />
            <SkeletonBlock width="88%" height={12} />
            <SkeletonBlock width="40%" height={12} />
          </View>
        </View>
      ))}
    </SkeletonLoadingArea>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    // The cards run past the bottom of a small screen.
    list: {
      flex: 1,
      gap: theme.spacing.lg,
      padding: theme.spacing.lg,
      overflow: 'hidden',
    },
  })
