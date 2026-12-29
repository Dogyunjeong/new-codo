import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import type { UserProfile } from '@base/shared-types'
import { testIds } from '../../../constants/testIds'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { ProfileStat } from './ProfileStat'

interface ProfileStatsProps {
  profile: UserProfile
  /** The steps this person may see. The profile's own count also holds private ones. */
  visibleStepsCount: number
  onFollowListPress: (tab: 'following' | 'followers') => void
}

export const ProfileStats: React.FC<ProfileStatsProps> = ({
  profile,
  visibleStepsCount,
  onFollowListPress,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.stats} testID={testIds.profile.stats}>
      <ProfileStat
        name={t('profile.view.stats.steps')}
        total={visibleStepsCount}
        testID={testIds.profile.postsCount}
      />
      <ProfileStat
        name={t('profile.view.stats.following')}
        total={profile.followingCount}
        onPress={() => onFollowListPress('following')}
        testID={testIds.profile.followingCount}
      />
      <ProfileStat
        name={t('profile.view.stats.followers')}
        total={profile.followersCount}
        onPress={() => onFollowListPress('followers')}
        testID={testIds.profile.followersCount}
      />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    stats: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.xxl,
      // The press areas are a little higher than the two lines of text.
      marginVertical: -2,
    },
  })
