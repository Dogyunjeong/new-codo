import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { testIds } from '../../constants/testIds'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getAvailableSignInProviders } from '../../services/auth/signInProviders'
import { Button } from '../common/Button'

interface ProviderSignInButtonsProps {
  /** Side by side saves height and shortens the titles to `Google` and `Apple`. */
  layout: 'stacked' | 'sideBySide'
  disabled: boolean
  onGooglePress: () => void
  onApplePress: () => void
}

/** The OR line and the buttons under it. Shows nothing on a device without Google and Apple. */
export const ProviderSignInButtons: React.FC<ProviderSignInButtonsProps> = ({
  layout,
  disabled,
  onGooglePress,
  onApplePress,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const { isGoogleAvailable, isAppleAvailable } = getAvailableSignInProviders()
  const isSideBySide = layout === 'sideBySide'
  const buttonStyle = isSideBySide && styles.sideBySideButton

  if (!isGoogleAvailable && !isAppleAvailable) {
    return null
  }

  return (
    <>
      <View style={styles.divider}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>{t('auth.providers.or')}</Text>
        <View style={styles.dividerLine} />
      </View>

      <View style={[styles.buttons, isSideBySide && styles.sideBySideButtons]}>
        {isGoogleAvailable && (
          <Button
            testID={testIds.auth.googleButton}
            title={t(isSideBySide ? 'auth.providers.google' : 'auth.providers.continueWithGoogle')}
            accessibilityLabel={t('auth.providers.continueWithGoogle')}
            iconName="google"
            variant="outline"
            size="large"
            disabled={disabled}
            onPress={onGooglePress}
            style={buttonStyle}
          />
        )}
        {isAppleAvailable && (
          <Button
            testID={testIds.auth.appleButton}
            title={t(isSideBySide ? 'auth.providers.apple' : 'auth.providers.continueWithApple')}
            accessibilityLabel={t('auth.providers.continueWithApple')}
            iconName="apple"
            variant="outline"
            size="large"
            disabled={disabled}
            onPress={onApplePress}
            style={buttonStyle}
          />
        )}
      </View>
    </>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    divider: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    dividerLine: {
      flex: 1,
      height: 1,
      backgroundColor: theme.colors.border,
    },
    dividerText: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
    buttons: {
      gap: theme.spacing.md,
    },
    sideBySideButtons: {
      flexDirection: 'row',
    },
    sideBySideButton: {
      flex: 1,
    },
  })
