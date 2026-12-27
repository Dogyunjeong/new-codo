import React, { ReactNode, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { KeyboardAvoidingView, ScrollView, StyleProp, StyleSheet, ViewStyle } from 'react-native'
import { Theme } from '../../constants/theme'
import type { AuthMessageKey } from '../../hooks/auth/useAuthRequest'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { ScreenFrame } from '../common/ScreenFrame'
import { AuthMessageBox } from './AuthMessageBox'

interface AuthScreenFrameProps {
  /** Stays in place above the part that scrolls */
  header?: ReactNode
  /** The brand, title or text that comes before the message box */
  introduction?: ReactNode
  /** A problem with the whole form. The screen scrolls up to its box when it appears. */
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
      scrollViewRef.current?.scrollTo({ y: 0, animated: false })
    }
  }, [message])

  return (
    <ScreenFrame>
      {header}
      <KeyboardAvoidingView behavior="padding" style={styles.keyboardArea}>
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={[styles.content, contentStyle]}
          keyboardShouldPersistTaps="handled"
        >
          {introduction}
          {message && <AuthMessageBox message={message} />}
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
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
