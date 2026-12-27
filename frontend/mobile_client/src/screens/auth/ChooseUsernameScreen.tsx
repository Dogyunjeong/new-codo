import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { AuthMessageBox } from '../../components/auth/AuthMessageBox'
import { AuthScreenFrame } from '../../components/auth/AuthScreenFrame'
import { authTestIds } from '../../components/auth/authTestIds'
import { TermsLine } from '../../components/auth/TermsLine'
import { UsernameField } from '../../components/auth/UsernameField'
import { UsernameSuggestionPanel } from '../../components/auth/UsernameSuggestionPanel'
import { Button } from '../../components/common/Button'
import { fontFamilies, Theme } from '../../constants/theme'
import { useChooseUsernameForm } from '../../hooks/auth/useChooseUsernameForm'
import { useThemedStyles } from '../../hooks/useThemedStyles'

/** It has no way back: the app opens once the account has a username. */
export const ChooseUsernameScreen: React.FC = () => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const {
    suggestedUsername,
    isTypingOwn,
    isTypingOwnRequested,
    typedUsername,
    changeTypedUsername,
    usernameErrorKey,
    registerInput,
    messageKey,
    isSaving,
    isBusy,
    shuffle,
    typeOwn,
    goBackToSuggestions,
    submit,
  } = useChooseUsernameForm()
  const message = messageKey && t(messageKey)

  return (
    <AuthScreenFrame message={message} contentStyle={styles.content}>
      <View style={styles.introduction}>
        <Text accessibilityRole="header" style={styles.title}>
          {t('auth.chooseUsername.title')}
        </Text>
        <Text style={styles.lead}>
          {t(isTypingOwn ? 'auth.chooseUsername.typingLead' : 'auth.chooseUsername.suggestionLead')}
        </Text>
      </View>
      {message && <AuthMessageBox message={message} />}

      {!isTypingOwn && (
        <UsernameSuggestionPanel
          suggestedUsername={suggestedUsername}
          disabled={isBusy}
          onShufflePress={shuffle}
          onTypeMyOwnPress={typeOwn}
        />
      )}
      {isTypingOwn && (
        <>
          <UsernameField
            ref={registerInput('username')}
            value={typedUsername}
            onChangeText={changeTypedUsername}
            errorMessage={usernameErrorKey && t(usernameErrorKey)}
            helperText={t('auth.fields.usernameHelp')}
            editable={!isBusy}
            autoFocus={isTypingOwnRequested}
            returnKeyType="done"
            onSubmitEditing={submit}
          />
          <Button
            testID={authTestIds.backToSuggestionsButton}
            title={t('auth.chooseUsername.backToSuggestions')}
            variant="ghost"
            disabled={isBusy}
            onPress={goBackToSuggestions}
          />
        </>
      )}

      <View style={styles.finish}>
        <Button
          testID={authTestIds.useUsernameButton}
          title={t(isSaving ? 'auth.chooseUsername.submitting' : 'auth.chooseUsername.submit')}
          size="large"
          disabled={isBusy}
          onPress={submit}
        />
        <Text style={styles.changeLater}>{t('auth.chooseUsername.changeLater')}</Text>
        <TermsLine />
      </View>
    </AuthScreenFrame>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    content: {
      gap: theme.spacing.xxl,
      paddingTop: 72,
      paddingBottom: theme.spacing.xxl,
    },
    introduction: {
      gap: theme.spacing.sm,
    },
    title: {
      fontFamily: fontFamilies.regular,
      fontSize: 28,
      lineHeight: 36,
      textAlign: 'center',
      color: theme.colors.primaryText,
    },
    lead: {
      ...theme.typography.body,
      textAlign: 'center',
      color: theme.colors.secondaryText,
    },
    // Sits at the bottom of a screen with room to spare.
    finish: {
      gap: theme.spacing.lg,
      marginTop: 'auto',
    },
    changeLater: {
      ...theme.typography.caption,
      textAlign: 'center',
      color: theme.colors.secondaryText,
    },
  })
