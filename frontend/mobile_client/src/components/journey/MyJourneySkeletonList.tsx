import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { JourneySkeletonBlock } from './JourneySkeletonBlock'
import { journeyTestIds } from './journeyTestIds'
import { createMyJourneyCardStyles, MY_JOURNEY_COVER_HEIGHT } from './myJourneyCardStyles'

const SKELETON_CARD_KEYS = ['first', 'second', 'third']

export const MyJourneySkeletonList: React.FC = () => {
  const { t } = useTranslation()
  const cardStyles = useThemedStyles(createMyJourneyCardStyles)
  const styles = useThemedStyles(createStyles)

  return (
    <View
      testID={journeyTestIds.myJourneys.loading}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('common.loading')}
      aria-busy
      style={styles.list}
    >
      {SKELETON_CARD_KEYS.map((key) => (
        <View key={key} style={cardStyles.card}>
          <JourneySkeletonBlock width="100%" height={MY_JOURNEY_COVER_HEIGHT} borderRadius={0} />
          <View style={cardStyles.body}>
            <JourneySkeletonBlock width="60%" height={20} />
            <JourneySkeletonBlock width="88%" height={12} />
            <JourneySkeletonBlock width="40%" height={12} />
          </View>
        </View>
      ))}
    </View>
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
