import React, { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import type { UserProfile } from '@base/shared-types'
import { testIds } from '../../../constants/testIds'
import { Theme } from '../../../constants/theme'
import { useTextBesideOthersStyle } from '../../../hooks/useTextBesideOthersStyle'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { Avatar } from '../../common/Avatar'
import { ShortenedText } from '../../common/ShortenedText'
import { ProfileStats } from './ProfileStats'
import { ProfileTags } from './ProfileTags'
import { profileViewTestIds } from './profileViewTestIds'

interface ProfileIntroProps {
  profile: UserProfile
  visibleStepsCount: number
  /** Edit and settings, or the follow button */
  actions: ReactNode
  /** Takes the place of a bio that was not written yet */
  bioPlaceholder?: ReactNode
  onFollowListPress: (tab: 'following' | 'followers') => void
}

/** With less room than this beside the picture and the buttons, the buttons take their own line. */
const NAMES_MIN_WIDTH = 100

export const ProfileIntro: React.FC<ProfileIntroProps> = ({
  profile,
  visibleStepsCount,
  actions,
  bioPlaceholder,
  onFollowListPress,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const namesBesideActions = useTextBesideOthersStyle(NAMES_MIN_WIDTH)

  return (
    <View style={styles.intro} testID={testIds.profile.header}>
      <View style={styles.identity}>
        <Avatar
          size="xlarge"
          src={profile.avatarUrl}
          name={profile.displayName}
          testID={testIds.profile.avatar}
        />
        <View style={namesBesideActions}>
          <ShortenedText
            accessibilityRole="header"
            style={styles.displayName}
            maxLines={2}
            testID={profileViewTestIds.displayName}
          >
            {profile.displayName}
          </ShortenedText>
          <ShortenedText style={styles.username} maxLines={1} testID={testIds.profile.username}>
            {t('profile.view.username', { username: profile.username })}
          </ShortenedText>
        </View>
        {actions}
      </View>

      {profile.bio ? (
        <Text style={styles.bio} testID={testIds.profile.bio}>
          {profile.bio}
        </Text>
      ) : (
        bioPlaceholder
      )}

      <ProfileStats
        profile={profile}
        visibleStepsCount={visibleStepsCount}
        onFollowListPress={onFollowListPress}
      />
      <ProfileTags interests={profile.interests} />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    intro: {
      gap: theme.spacing.lg,
      paddingTop: theme.spacing.xxl,
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.lg,
    },
    identity: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: theme.spacing.lg,
    },
    displayName: {
      ...theme.typography.question,
      lineHeight: 28,
      color: theme.colors.primaryText,
    },
    username: {
      ...theme.typography.body,
      color: theme.colors.secondaryText,
    },
    bio: {
      ...theme.typography.body,
      marginTop: theme.spacing.sm,
      color: theme.colors.primaryText,
    },
  })
