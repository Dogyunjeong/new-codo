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
import { TermsLine } from '../../components/auth/TermsLine'
import { UsernameField } from '../../components/auth/UsernameField'
import { Button } from '../../components/common/Button'
import { TextField } from '../../components/common/TextField'
import { testIds } from '../../constants/testIds'
import { fontFamilies, Theme } from '../../constants/theme'
import { useSignUpForm } from '../../hooks/auth/useSignUpForm'
import { useThemedStyles } from '../../hooks/useThemedStyles'

interface SignupScreenProps {
  onLogInPress: () => void
}

export const SignupScreen: React.FC<SignupScreenProps> = ({ onLogInPress }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const {
    values,
    changeField,
    checkFieldOnBlur,
    fieldErrorKeys,
    isEmailInUse,
    registerInput,
    focusField,
    messageKey,
    isBusy,
    isSigningUpWithEmail,
    submit,
    continueWithGoogle,
    continueWithApple,
  } = useSignUpForm()
  const message = messageKey && t(messageKey)

  return (
    <AuthScreenFrame message={message} contentStyle={styles.content}>
      <AuthBrand style={styles.brand} />
      {message && <AuthMessageBox message={message} />}

      <View style={styles.fields}>
        <TextField
          ref={registerInput('name')}
          testID={testIds.auth.nameInput}
          label={t('auth.fields.name')}
          value={values.name}
          onChangeText={changeField('name')}
          onBlur={checkFieldOnBlur('name')}
          errorMessage={fieldErrorKeys.name && t(fieldErrorKeys.name)}
          editable={!isBusy}
          autoComplete="name"
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => focusField('username')}
        />
        <UsernameField
          ref={registerInput('username')}
          value={values.username}
          onChangeText={changeField('username')}
          onBlur={checkFieldOnBlur('username')}
          errorMessage={fieldErrorKeys.username && t(fieldErrorKeys.username)}
          editable={!isBusy}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => focusField('email')}
        />
        <View>
          <AuthEmailField
            ref={registerInput('email')}
            value={values.email}
            onChangeText={changeField('email')}
            onBlur={checkFieldOnBlur('email')}
            errorMessage={fieldErrorKeys.email && t(fieldErrorKeys.email)}
            editable={!isBusy}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => focusField('password')}
          />
          {isEmailInUse && (
            <AuthTextLink
              testID={authTestIds.logInInsteadLink}
              title={t('auth.signUp.logInInstead')}
              onPress={onLogInPress}
              style={styles.logInInstead}
              textStyle={styles.logInInsteadText}
            />
          )}
        </View>
        <TextField
          ref={registerInput('password')}
          testID={testIds.auth.passwordInput}
          label={t('auth.fields.password')}
          isPassword
          value={values.password}
          onChangeText={changeField('password')}
          onBlur={checkFieldOnBlur('password')}
          errorMessage={fieldErrorKeys.password && t(fieldErrorKeys.password)}
          helperText={t('auth.fields.newPasswordHelp')}
          editable={!isBusy}
          autoComplete="new-password"
          returnKeyType="go"
          onSubmitEditing={submit}
        />
        <Button
          testID={testIds.auth.signupButton}
          title={t(isSigningUpWithEmail ? 'auth.signUp.submitting' : 'auth.signUp.submit')}
          size="large"
          disabled={isBusy}
          onPress={submit}
          style={styles.submitButton}
        />
      </View>

      <ProviderSignInButtons
        layout="sideBySide"
        disabled={isBusy}
        onGooglePress={continueWithGoogle}
        onApplePress={continueWithApple}
      />
      <TermsLine style={styles.terms} />

      <AuthSwitchLine
        question={t('auth.signUp.alreadyHaveAccount')}
        linkTitle={t('auth.signUp.logIn')}
        onLinkPress={onLogInPress}
        disabled={isBusy}
        linkTestID={authTestIds.logInLink}
      />
    </AuthScreenFrame>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    content: {
      gap: theme.spacing.md,
      paddingTop: theme.spacing.md,
      paddingBottom: theme.spacing.lg,
    },
    brand: {
      marginBottom: theme.spacing.xs,
    },
    fields: {
      gap: theme.spacing.lg,
    },
    // Keeps the 44pt touch area without pushing the fields far apart.
    logInInstead: {
      alignSelf: 'flex-start',
      marginTop: -theme.spacing.sm,
      marginBottom: -theme.spacing.md,
    },
    logInInsteadText: {
      ...theme.typography.caption,
      fontFamily: fontFamilies.medium,
      color: theme.colors.danger,
    },
    submitButton: {
      marginTop: theme.spacing.xs,
    },
    terms: {
      marginVertical: theme.spacing.xs,
    },
  })
