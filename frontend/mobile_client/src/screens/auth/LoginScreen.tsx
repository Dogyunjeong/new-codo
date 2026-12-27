import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { AuthBrand } from '../../components/auth/AuthBrand'
import { AuthEmailField } from '../../components/auth/AuthEmailField'
import { AuthMessageBox } from '../../components/auth/AuthMessageBox'
import { AuthScreenFrame } from '../../components/auth/AuthScreenFrame'
import { AuthSwitchLine } from '../../components/auth/AuthSwitchLine'
import { authTestIds } from '../../components/auth/authTestIds'
import { AuthTextLink } from '../../components/auth/AuthTextLink'
import { ProviderSignInButtons } from '../../components/auth/ProviderSignInButtons'
import { Button } from '../../components/common/Button'
import { TextField } from '../../components/common/TextField'
import { testIds } from '../../constants/testIds'
import { fontFamilies, Theme } from '../../constants/theme'
import { useLoginForm } from '../../hooks/auth/useLoginForm'
import { useThemedStyles } from '../../hooks/useThemedStyles'

interface LoginScreenProps {
  onSignUpPress: () => void
  onForgotPasswordPress: () => void
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onSignUpPress,
  onForgotPasswordPress,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const {
    email,
    password,
    changeEmail,
    changePassword,
    fieldErrorKeys,
    registerInput,
    focusPassword,
    messageKey,
    isBusy,
    isLoggingInWithEmail,
    submit,
    continueWithGoogle,
    continueWithApple,
  } = useLoginForm()
  const message = messageKey && t(messageKey)

  return (
    <AuthScreenFrame message={message} contentStyle={styles.content}>
      <AuthBrand style={styles.brand} />
      {message && <AuthMessageBox message={message} />}

      <AuthEmailField
        ref={registerInput('email')}
        value={email}
        onChangeText={changeEmail}
        errorMessage={fieldErrorKeys.email && t(fieldErrorKeys.email)}
        editable={!isBusy}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={focusPassword}
      />
      <View>
        <TextField
          ref={registerInput('password')}
          testID={testIds.auth.passwordInput}
          label={t('auth.fields.password')}
          isPassword
          value={password}
          onChangeText={changePassword}
          errorMessage={fieldErrorKeys.password && t(fieldErrorKeys.password)}
          editable={!isBusy}
          autoComplete="current-password"
          returnKeyType="go"
          onSubmitEditing={submit}
        />
        <AuthTextLink
          testID={testIds.auth.forgotPasswordButton}
          title={t('auth.logIn.forgotPassword')}
          onPress={onForgotPasswordPress}
          disabled={isBusy}
          style={styles.forgotPassword}
          textStyle={styles.forgotPasswordText}
        />
        <Button
          testID={testIds.auth.loginButton}
          title={t(isLoggingInWithEmail ? 'auth.logIn.submitting' : 'auth.logIn.submit')}
          size="large"
          disabled={isBusy}
          onPress={submit}
          style={styles.submitButton}
        />
      </View>

      <ProviderSignInButtons
        layout="stacked"
        disabled={isBusy}
        onGooglePress={continueWithGoogle}
        onApplePress={continueWithApple}
      />

      <AuthSwitchLine
        question={t('auth.logIn.newHere')}
        linkTitle={t('auth.logIn.signUp')}
        onLinkPress={onSignUpPress}
        disabled={isBusy}
        linkTestID={authTestIds.signUpLink}
      />
    </AuthScreenFrame>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    content: {
      gap: theme.spacing.lg,
      paddingTop: 72,
      paddingBottom: theme.spacing.lg,
    },
    brand: {
      marginBottom: theme.spacing.lg,
    },
    forgotPassword: {
      alignSelf: 'flex-end',
      marginTop: theme.spacing.xs,
    },
    forgotPasswordText: {
      fontFamily: fontFamilies.regular,
      textDecorationLine: 'none',
    },
    submitButton: {
      marginTop: theme.spacing.md,
    },
  })
