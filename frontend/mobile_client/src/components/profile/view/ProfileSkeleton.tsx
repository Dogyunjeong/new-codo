import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { profileViewTestIds } from './profileViewTestIds'
import { SectionBand } from './SectionBand'
import { SkeletonBlock } from './SkeletonBlock'
import { StepSkeleton } from './StepSkeleton'

/** The shape of a profile while it loads. */
export const ProfileSkeleton: React.FC = () => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <View
      testID={profileViewTestIds.loading}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('common.loading')}
      aria-busy
      style={styles.profile}
    >
      <View style={styles.intro}>
        <View style={styles.identity}>
          <SkeletonBlock width={80} height={80} isRound />
          <View style={styles.names}>
            <SkeletonBlock width={120} height={18} />
            <SkeletonBlock width={88} height={14} />
          </View>
          <SkeletonBlock width={56} height={32} />
        </View>
        <SkeletonBlock width="92%" height={14} />
        <View style={styles.stats}>
          <SkeletonBlock width={44} height={40} />
          <SkeletonBlock width={52} height={40} />
          <SkeletonBlock width={52} height={40} />
        </View>
      </View>
      <SectionBand />
      <View style={styles.journeys}>
        <SkeletonBlock width={120} height={20} />
        <View style={styles.journeyCards}>
          <SkeletonBlock width={200} height={300} />
          <SkeletonBlock width={200} height={300} />
        </View>
      </View>
      <SectionBand />
      <StepSkeleton />
    </View>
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
      gap: theme.spacing.xl,
    },
    journeys: {
      gap: theme.spacing.lg,
      padding: theme.spacing.lg,
    },
    journeyCards: {
      flexDirection: 'row',
      gap: theme.spacing.lg,
    },
  })
