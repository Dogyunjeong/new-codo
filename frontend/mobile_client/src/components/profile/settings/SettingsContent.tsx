import Constants from 'expo-constants'
import { useRouter } from 'expo-router'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { ScrollView, StyleSheet } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useAuth } from '../../../contexts/AuthContext'
import { useGoBackToProfile } from '../../../hooks/profile/useGoBackToProfile'
import { useSettingsLogOut } from '../../../hooks/profile/useSettingsLogOut'
import { useSettingsPasswordReset } from '../../../hooks/profile/useSettingsPasswordReset'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { ConfirmDialog } from '../../common/ConfirmDialog'
import { ScreenHeader } from '../../common/ScreenHeader'
import { SettingsActionRow } from './SettingsActionRow'
import { SettingsGroup } from './SettingsGroup'
import { settingsTestIds } from './settingsTestIds'
import { SettingsValueRow } from './SettingsValueRow'

const APP_VERSION = Constants.expoConfig?.version

export const SettingsContent: React.FC = () => {
  const { t } = useTranslation()
  const router = useRouter()
  const styles = useThemedStyles(createStyles)
  const goBackToProfile = useGoBackToProfile()
  const { user } = useAuth()
  const { canResetPassword, isSendingResetLink, sendResetLink } = useSettingsPasswordReset()
  const { isAskingToLogOut, isLoggingOut, askToLogOut, stayLoggedIn, logOut } = useSettingsLogOut()

  return (
    <>
      <ScreenHeader
        testID={settingsTestIds.screen}
        title={t('profile.settings.title')}
        onBackPress={goBackToProfile}
      />
      {/* The gaps between the groups show the grey behind them. */}
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.groups}>
        <SettingsGroup>
          <SettingsActionRow
            testID={settingsTestIds.editProfileRow}
            label={t('profile.settings.editProfile')}
            opensScreen
            onPress={() => router.push('/edit-profile')}
          />
        </SettingsGroup>
        <SettingsGroup title={t('profile.settings.account.title')}>
          {user?.email && (
            <SettingsValueRow
              testID={settingsTestIds.emailRow}
              label={t('profile.settings.account.email')}
              value={user.email}
            />
          )}
          {canResetPassword && (
            <SettingsActionRow
              testID={settingsTestIds.changePasswordRow}
              label={t('profile.settings.account.changePassword')}
              description={t('profile.settings.account.changePasswordDescription')}
              isBusy={isSendingResetLink}
              onPress={sendResetLink}
            />
          )}
          <SettingsActionRow
            testID={settingsTestIds.blockedPeopleRow}
            label={t('profile.blocking.title')}
            opensScreen
            onPress={() => router.push('/blocked-people')}
          />
        </SettingsGroup>
        {APP_VERSION && (
          <SettingsGroup title={t('profile.settings.about.title')}>
            <SettingsValueRow
              testID={settingsTestIds.versionRow}
              label={t('profile.settings.about.version')}
              value={APP_VERSION}
            />
          </SettingsGroup>
        )}
        <SettingsGroup>
          <SettingsActionRow
            testID={settingsTestIds.logOutRow}
            label={t('profile.settings.logOut.action')}
            onPress={askToLogOut}
          />
        </SettingsGroup>
        <SettingsGroup>
          <SettingsActionRow
            testID={settingsTestIds.deleteAccountRow}
            label={t('profile.deleteAccount.title')}
            isDestructive
            opensScreen
            onPress={() => router.push('/delete-account')}
          />
        </SettingsGroup>
      </ScrollView>
      <ConfirmDialog
        isVisible={isAskingToLogOut}
        title={t('profile.settings.logOut.title')}
        message={t('profile.settings.logOut.message')}
        confirmLabel={t('profile.settings.logOut.action')}
        isConfirming={isLoggingOut}
        onCancel={stayLoggedIn}
        onConfirm={logOut}
      />
    </>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    scrollView: {
      flex: 1,
    },
    groups: {
      gap: theme.spacing.md,
      backgroundColor: theme.colors.surfaceMuted,
    },
  })
