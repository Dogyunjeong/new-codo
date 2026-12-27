import type { StepDetails } from '@base/shared-types'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Theme } from '../../../constants/theme'
import { ProfileOwner } from '../../../hooks/profile/profileData'
import { useProfileData } from '../../../hooks/profile/useProfileData'
import { useProfileNavigation } from '../../../hooks/profile/useProfileNavigation'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { EmptyState, ErrorState, ScreenHeader } from '../../common'
import { StepMenu } from '../../feed/StepMenu'
import { BlockedProfile } from '../blocking/BlockedProfile'
import { OtherProfileMenu } from '../blocking/OtherProfileMenu'
import { OtherProfileMenuButton } from '../blocking/OtherProfileMenuButton'
import { ProfileContent } from './ProfileContent'
import { ProfileSkeleton } from './ProfileSkeleton'
import { profileViewTestIds } from './profileViewTestIds'
import { SettingsButton } from './SettingsButton'

interface ProfileViewProps extends ProfileOwner {
  /** Shows a header with a back button, for a profile outside the tabs. */
  onBackPress?: () => void
}

/**
 * The signed-in user's own profile, or someone else's. Give it a `key` with the
 * user's id, so another person's profile starts empty.
 */
export const ProfileView: React.FC<ProfileViewProps> = ({ userId, isOwnProfile, onBackPress }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const navigation = useProfileNavigation()
  const profileData = useProfileData({ userId, isOwnProfile })
  const { status, overview } = profileData
  // Both menus are here and not in the content, because the content goes away
  // when the person is blocked, before the dialog that asked has closed.
  const [menuStep, setMenuStep] = useState<StepDetails | null>(null)
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false)
  const [isJustBlocked, setIsJustBlocked] = useState(false)

  const renderBody = () => {
    if (overview?.isBlockedByMe) {
      return <BlockedProfile person={overview.profile} isJustBlocked={isJustBlocked} />
    }

    if (overview) {
      return (
        <ProfileContent
          overview={overview}
          profileData={profileData}
          isOwnProfile={isOwnProfile}
          onStepMenuPress={setMenuStep}
        />
      )
    }

    switch (status) {
      case 'notFound':
        return (
          <EmptyState
            iconName="user-slash"
            title={t('profile.view.notFound.title')}
            message={t('profile.view.notFound.message')}
            actionLabel={t('common.actions.goHome')}
            onActionPress={navigation.openHomeTab}
            testID={profileViewTestIds.notFound}
          />
        )
      case 'failed':
        return (
          <>
            {/* Settings stay in reach, because that is where logging out is. */}
            {isOwnProfile && (
              <View style={styles.settings}>
                <SettingsButton onPress={navigation.openSettings} />
              </View>
            )}
            <ErrorState
              title={t(`profile.view.loadError.${isOwnProfile ? 'own' : 'other'}`)}
              onRetry={profileData.retryLoadingProfile}
              testID={profileViewTestIds.loadError}
            />
          </>
        )
      default:
        return <ProfileSkeleton />
    }
  }

  const canBlock = !isOwnProfile && overview && !overview.isBlockedByMe

  const headerTitle = overview
    ? t('profile.view.username', { username: overview.profile.username })
    : t('profile.view.title')

  return (
    <SafeAreaView style={styles.screen} edges={onBackPress ? ['top', 'bottom'] : ['top']}>
      {onBackPress && (
        <ScreenHeader
          title={headerTitle}
          onBackPress={onBackPress}
          rightContent={
            canBlock && (
              <OtherProfileMenuButton
                person={overview.profile}
                onPress={() => setIsProfileMenuOpen(true)}
              />
            )
          }
          testID={profileViewTestIds.header}
        />
      )}
      {renderBody()}
      <StepMenu
        step={menuStep}
        onClose={() => setMenuStep(null)}
        onAuthorBlocked={() => setIsJustBlocked(true)}
      />
      {!isOwnProfile && overview && (
        <OtherProfileMenu
          person={overview.profile}
          isOpen={isProfileMenuOpen}
          onClose={() => setIsProfileMenuOpen(false)}
          onBlocked={() => setIsJustBlocked(true)}
        />
      )}
    </SafeAreaView>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    settings: {
      alignItems: 'flex-end',
      paddingHorizontal: theme.spacing.lg,
    },
  })
