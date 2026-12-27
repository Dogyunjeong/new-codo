import type { User as FirebaseUser } from 'firebase/auth'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useAuth } from '../../../contexts/AuthContext'
import { useDeleteAccount } from '../../../hooks/profile/useDeleteAccount'
import { useGoBackToSettings } from '../../../hooks/profile/useGoBackToSettings'
import { useSettingsLogOut } from '../../../hooks/profile/useSettingsLogOut'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { AuthMessageBox } from '../../auth/AuthMessageBox'
import { AuthScreenFrame } from '../../auth/AuthScreenFrame'
import { Button } from '../../common/Button'
import { ConfirmDialog } from '../../common/ConfirmDialog'
import { ScreenHeader } from '../../common/ScreenHeader'
import { deleteAccountTestIds } from './deleteAccountTestIds'
import { DeletionSummary } from './DeletionSummary'
import { IdentityForm } from './IdentityForm'

interface DeleteAccountContentProps {
  firebaseUser: FirebaseUser
}

const DeleteAccountContent: React.FC<DeleteAccountContentProps> = ({ firebaseUser }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const goBackToSettings = useGoBackToSettings()
  const { isDeletionUnfinished } = useAuth()
  const { isLoggingOut, logOut } = useSettingsLogOut()
  const {
    messageKey,
    setMessageKey,
    isAskingToDelete,
    askToDelete,
    keepAccount,
    isDeleting,
    deleteForGood,
  } = useDeleteAccount()

  return (
    <AuthScreenFrame
      header={
        <ScreenHeader
          testID={deleteAccountTestIds.header}
          title={t(
            isDeletionUnfinished
              ? 'profile.deleteAccount.unfinished.title'
              : 'profile.deleteAccount.title'
          )}
          onBackPress={isDeletionUnfinished ? undefined : goBackToSettings}
        />
      }
      contentStyle={styles.content}
    >
      <Text testID={deleteAccountTestIds.lead} style={styles.lead}>
        {t(
          isDeletionUnfinished
            ? 'profile.deleteAccount.unfinished.lead'
            : 'profile.deleteAccount.lead'
        )}
      </Text>
      <DeletionSummary />
      <View style={styles.identity}>
        <Text accessibilityRole="header" style={styles.identityTitle}>
          {t('profile.deleteAccount.identity.title')}
        </Text>
        {messageKey && <AuthMessageBox message={t(messageKey)} />}
        <IdentityForm
          firebaseUser={firebaseUser}
          onConfirmed={askToDelete}
          onMessageChange={setMessageKey}
        />
        {isDeletionUnfinished && (
          <Button
            testID={deleteAccountTestIds.logOutButton}
            title={t('profile.deleteAccount.unfinished.logOut')}
            variant="ghost"
            size="large"
            loading={isLoggingOut}
            onPress={logOut}
          />
        )}
      </View>
      <ConfirmDialog
        testID={deleteAccountTestIds.dialog}
        isVisible={isAskingToDelete}
        title={t(
          isDeleting
            ? 'profile.deleteAccount.progress.title'
            : 'profile.deleteAccount.confirmDialog.title'
        )}
        message={t(
          isDeleting
            ? 'profile.deleteAccount.progress.message'
            : 'profile.deleteAccount.confirmDialog.message'
        )}
        confirmLabel={t('profile.deleteAccount.confirmDialog.confirm')}
        cancelLabel={
          isDeletionUnfinished ? undefined : t('profile.deleteAccount.confirmDialog.keep')
        }
        isDestructive
        isConfirming={isDeleting}
        onConfirm={deleteForGood}
        onCancel={keepAccount}
      />
    </AuthScreenFrame>
  )
}

/** Also the only screen of an account whose deletion began earlier and did not finish. */
export const DeleteAccountScreen: React.FC = () => {
  const { firebaseUser } = useAuth()

  // Signed out: the root navigator is about to show the login screen.
  if (!firebaseUser) {
    return null
  }

  // Another tab can switch the account. The next person must not get this one's dialog or password.
  return <DeleteAccountContent key={firebaseUser.uid} firebaseUser={firebaseUser} />
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    content: {
      gap: theme.spacing.xxl,
      paddingVertical: theme.spacing.xxl,
    },
    lead: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
    identity: {
      gap: theme.spacing.md,
    },
    identityTitle: {
      ...theme.typography.button,
      color: theme.colors.primaryText,
    },
  })
