import type { User as FirebaseUser } from 'firebase/auth'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import type { DeleteAccountMessageKey } from '../../../hooks/profile/deleteAccountMessages'
import { useIdentityConfirmation } from '../../../hooks/profile/useIdentityConfirmation'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { ConfirmedIdentity, getIdentityMethods } from '../../../services/auth/identityConfirmation'
import { isLinkedToApple } from '../../../services/auth/linkedProviders'
import { Button } from '../../common/Button'
import { TextField } from '../../common/TextField'
import { deleteAccountTestIds } from './deleteAccountTestIds'

interface IdentityFormProps {
  firebaseUser: FirebaseUser
  onConfirmed: (confirmedIdentity: ConfirmedIdentity) => void
  onMessageChange: (messageKey: DeleteAccountMessageKey | undefined) => void
}

/** Asks for the password, or for Google or Apple when the account has no password. */
export const IdentityForm: React.FC<IdentityFormProps> = ({
  firebaseUser,
  onConfirmed,
  onMessageChange,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const methods = getIdentityMethods(firebaseUser)
  const {
    password,
    changePassword,
    passwordErrorKey,
    registerPasswordInput,
    runningMethod,
    confirmWithPassword,
    confirmWithGoogle,
    confirmWithApple,
  } = useIdentityConfirmation({ firebaseUser, onConfirmed, onMessageChange })
  const isBusy = runningMethod !== undefined

  if (methods.length === 0) {
    return (
      <Text testID={deleteAccountTestIds.otherDeviceNotice} style={styles.help}>
        {t(
          isLinkedToApple(firebaseUser)
            ? 'profile.deleteAccount.identity.appleElsewhere'
            : 'profile.deleteAccount.identity.googleElsewhere'
        )}
      </Text>
    )
  }

  if (methods.includes('password')) {
    return (
      <View style={styles.form}>
        <TextField
          ref={registerPasswordInput}
          testID={deleteAccountTestIds.passwordInput}
          label={t('profile.deleteAccount.identity.passwordLabel', {
            email: firebaseUser.email ?? '',
          })}
          isPassword
          value={password}
          onChangeText={changePassword}
          errorMessage={passwordErrorKey && t(passwordErrorKey)}
          editable={!isBusy}
          autoComplete="current-password"
          returnKeyType="go"
          onSubmitEditing={confirmWithPassword}
        />
        <Button
          testID={deleteAccountTestIds.continueButton}
          title={t(
            isBusy
              ? 'profile.deleteAccount.identity.submitting'
              : 'profile.deleteAccount.identity.submit'
          )}
          variant="danger"
          size="large"
          disabled={isBusy}
          onPress={confirmWithPassword}
        />
      </View>
    )
  }

  return (
    <View style={styles.form}>
      <Text style={styles.help}>{t('profile.deleteAccount.identity.providerHelp')}</Text>
      {methods.includes('google') && (
        <Button
          testID={deleteAccountTestIds.googleButton}
          title={t('auth.providers.continueWithGoogle')}
          iconName="google"
          variant="outline"
          size="large"
          disabled={isBusy}
          onPress={confirmWithGoogle}
        />
      )}
      {methods.includes('apple') && (
        <Button
          testID={deleteAccountTestIds.appleButton}
          title={t('auth.providers.continueWithApple')}
          iconName="apple"
          variant="outline"
          size="large"
          disabled={isBusy}
          onPress={confirmWithApple}
        />
      )}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    form: {
      gap: theme.spacing.md,
    },
    help: {
      ...theme.typography.body,
      color: theme.colors.secondaryText,
    },
  })
