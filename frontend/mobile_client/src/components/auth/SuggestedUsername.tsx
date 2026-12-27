import React, { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { AccessibilityInfo, Platform, StyleSheet, Text, View } from 'react-native'
import { fontFamilies, Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { authTestIds } from './authTestIds'
import { UsernameWordBlocks } from './UsernameWordBlocks'

interface SuggestedUsernameProps {
  username: string
}

export const SuggestedUsername: React.FC<SuggestedUsernameProps> = ({ username }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const announcedUsernameRef = useRef(username)
  const usernameLabel = t('auth.chooseUsername.suggestedUsernameLabel', { username })

  useEffect(() => {
    if (announcedUsernameRef.current === username) {
      return
    }

    announcedUsernameRef.current = username

    // Android and the web announce the new name through its live region, which iOS
    // lacks. `queue` lets the message box finish when both change.
    if (Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibilityWithOptions(usernameLabel, { queue: true })
    }
  }, [username, usernameLabel])

  return (
    <View style={styles.suggestion}>
      <UsernameWordBlocks username={username} />
      <Text
        testID={authTestIds.usernameSuggestion}
        role="status"
        aria-live="polite"
        accessibilityLabel={usernameLabel}
        style={styles.username}
      >
        {t('auth.chooseUsername.suggestedUsername', { username })}
      </Text>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    suggestion: {
      alignItems: 'center',
      gap: theme.spacing.lg,
    },
    username: {
      fontFamily: fontFamilies.regular,
      fontSize: 18,
      lineHeight: 24,
      maxWidth: '100%',
      textAlign: 'center',
      color: theme.colors.primaryText,
    },
  })
