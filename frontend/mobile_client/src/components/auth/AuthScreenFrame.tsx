import React, { ReactNode, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Keyboard, Platform, ScrollView, StyleProp, StyleSheet, ViewStyle } from 'react-native'
import { Theme } from '../../constants/theme'
import type { AuthMessageKey } from '../../hooks/auth/useAuthRequest'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { KeyboardArea } from '../common/KeyboardArea'
import { ScreenFrame } from '../common/ScreenFrame'
import { AuthMessageBox } from './AuthMessageBox'

/**
 * The on-screen keyboard would cover the button to try again. The web has no such keyboard, and
 * this would only take the focus away from someone who types.
 */
const closeOnScreenKeyboard = () => {
  if (Platform.OS === 'web') {
    return
  }

  Keyboard.dismiss()
}

interface AuthScreenFrameProps {
  /** Stays in place above the part that scrolls */
  header?: ReactNode
  /** The brand, title or text that comes before the message box */
  introduction?: ReactNode
  /** A problem with the whole form. Its box and the form come fully into view when it appears. */
  messageKey?: AuthMessageKey
  contentStyle?: StyleProp<ViewStyle>
  children: ReactNode
}

export const AuthScreenFrame: React.FC<AuthScreenFrameProps> = ({
  header,
  introduction,
  messageKey,
  contentStyle,
  children,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const scrollViewRef = useRef<ScrollView>(null)
  const message = messageKey && t(messageKey)

  useEffect(() => {
    if (message) {
      closeOnScreenKeyboard()
      scrollViewRef.current?.scrollTo({ y: 0, animated: false })
    }
  }, [message])

  return (
    <ScreenFrame>
      {header}
      <KeyboardArea style={styles.keyboardArea}>
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={[styles.content, contentStyle]}
          keyboardShouldPersistTaps="handled"
        >
          {introduction}
          {message && <AuthMessageBox message={message} />}
          {children}
        </ScrollView>
      </KeyboardArea>
    </ScreenFrame>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    keyboardArea: {
      flex: 1,
    },
    content: {
      flexGrow: 1,
      alignSelf: 'center',
      width: '100%',
      maxWidth: 480,
      paddingHorizontal: theme.spacing.xxl,
    },
  })
