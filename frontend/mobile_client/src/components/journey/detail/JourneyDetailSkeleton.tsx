import React from 'react'
import { useTranslation } from 'react-i18next'
import { ScrollView, StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { JourneySkeletonBlock } from '../JourneySkeletonBlock'
import { journeyTestIds } from '../journeyTestIds'
import { JOURNEY_COVER_HEIGHT } from './journeyDetailSizes'
import { JourneyStepSkeleton } from './JourneyStepSkeleton'

export const JourneyDetailSkeleton: React.FC = () => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <ScrollView scrollEnabled={false}>
      <View
        testID={journeyTestIds.detail.loading}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={t('common.loading')}
        aria-busy
      >
        <JourneySkeletonBlock width="100%" height={JOURNEY_COVER_HEIGHT} borderRadius={0} />
        <View style={styles.summary}>
          <JourneySkeletonBlock width="64%" height={24} />
          <JourneySkeletonBlock width="80%" height={12} />
          <JourneySkeletonBlock width="92%" height={14} />
        </View>
        <View style={styles.owner}>
          <JourneySkeletonBlock width={40} height={40} borderRadius={20} />
          <View style={styles.ownerTexts}>
            <JourneySkeletonBlock width={104} height={14} />
            <JourneySkeletonBlock width={80} height={12} />
          </View>
        </View>
        <View style={styles.band} />
        <View style={styles.steps}>
          <JourneyStepSkeleton />
          <JourneyStepSkeleton />
        </View>
      </View>
    </ScrollView>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    summary: {
      gap: theme.spacing.sm,
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.lg,
      paddingBottom: theme.spacing.sm,
    },
    owner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      minHeight: 56,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
    },
    ownerTexts: {
      gap: theme.spacing.sm,
    },
    band: {
      height: theme.spacing.md,
      marginTop: theme.spacing.sm,
      backgroundColor: theme.colors.surfaceMuted,
    },
    steps: {
      gap: theme.spacing.xxxl,
      padding: theme.spacing.lg,
    },
  })
