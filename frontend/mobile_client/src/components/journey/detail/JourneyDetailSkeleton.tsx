import React from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { SkeletonAvatarWithLines } from '../../common/SkeletonAvatarWithLines'
import { SkeletonBlock } from '../../common/SkeletonBlock'
import { SkeletonLoadingArea } from '../../common/SkeletonLoadingArea'
import { journeyTestIds } from '../journeyTestIds'
import { JOURNEY_COVER_HEIGHT } from './journeyDetailSizes'
import { JourneyStepSkeleton } from './JourneyStepSkeleton'

export const JourneyDetailSkeleton: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return (
    <ScrollView scrollEnabled={false}>
      <SkeletonLoadingArea testID={journeyTestIds.detail.loading}>
        <SkeletonBlock width="100%" height={JOURNEY_COVER_HEIGHT} radius="none" />
        <View style={styles.summary}>
          <SkeletonBlock width="64%" height={24} />
          <SkeletonBlock width="80%" height={12} />
          <SkeletonBlock width="92%" height={14} />
        </View>
        <SkeletonAvatarWithLines
          avatarSize={40}
          firstLine={{ width: 104, height: 14 }}
          secondLine={{ width: 80, height: 12 }}
          style={styles.owner}
        />
        <View style={styles.band} />
        <View style={styles.steps}>
          <JourneyStepSkeleton />
          <JourneyStepSkeleton />
        </View>
      </SkeletonLoadingArea>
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
      minHeight: 56,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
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
