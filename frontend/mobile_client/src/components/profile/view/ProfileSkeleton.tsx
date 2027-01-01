import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { SectionBand } from '../../common/SectionBand'
import { SkeletonBlock } from '../../common/SkeletonBlock'
import { SkeletonLoadingArea } from '../../common/SkeletonLoadingArea'
import { profileViewTestIds } from './profileViewTestIds'
import { StepSkeleton } from './StepSkeleton'

/** The shape of a profile while it loads. */
export const ProfileSkeleton: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return (
    <SkeletonLoadingArea testID={profileViewTestIds.loading} style={styles.profile}>
      <View style={styles.intro}>
        <View style={styles.identity}>
          <SkeletonBlock isStill width={80} height={80} radius="full" />
          <View style={styles.names}>
            <SkeletonBlock isStill width={120} height={18} />
            <SkeletonBlock isStill width={88} height={14} />
          </View>
          <SkeletonBlock isStill width={56} height={32} />
        </View>
        <SkeletonBlock isStill width="92%" height={14} />
        <View style={styles.stats}>
          <SkeletonBlock isStill width={44} height={40} />
          <SkeletonBlock isStill width={52} height={40} />
          <SkeletonBlock isStill width={52} height={40} />
        </View>
      </View>
      <SectionBand />
      <View style={styles.journeys}>
        <SkeletonBlock isStill width={120} height={20} />
        <View style={styles.journeyCards}>
          <SkeletonBlock isStill width={200} height={300} />
          <SkeletonBlock isStill width={200} height={300} />
        </View>
      </View>
      <SectionBand />
      <StepSkeleton />
    </SkeletonLoadingArea>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    // Cut off at the bottom of the screen, like the profile itself.
    profile: {
      flex: 1,
      overflow: 'hidden',
    },
    intro: {
      gap: theme.spacing.lg,
      paddingTop: theme.spacing.xxl,
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.lg,
    },
    identity: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.lg,
    },
    names: {
      flex: 1,
      gap: theme.spacing.sm,
    },
    stats: {
      flexDirection: 'row',
      gap: theme.spacing.xxl,
    },
    journeys: {
      gap: theme.spacing.lg,
      padding: theme.spacing.lg,
      paddingBottom: theme.spacing.xxl,
    },
    journeyCards: {
      flexDirection: 'row',
      gap: theme.spacing.lg,
    },
  })
