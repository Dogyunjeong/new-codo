import React, { ReactNode, useEffect, useRef } from 'react'
import { KeyboardAvoidingView, ScrollView, StyleProp, StyleSheet, ViewStyle } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

interface AuthScreenFrameProps {
  /** Stays in place above the part that scrolls */
  header?: ReactNode
  /** The text of the message box. The screen scrolls up to it when it appears. */
  message?: string
  contentStyle?: StyleProp<ViewStyle>
  children: ReactNode
}

export const AuthScreenFrame: React.FC<AuthScreenFrameProps> = ({
  header,
  message,
  contentStyle,
  children,
}) => {
  const styles = useThemedStyles(createStyles)
  const scrollViewRef = useRef<ScrollView>(null)

  useEffect(() => {
    if (message) {
      scrollViewRef.current?.scrollTo({ y: 0, animated: false })
    }
  }, [message])

  return (
    <SafeAreaView style={styles.screen}>
      {header}
      <KeyboardAvoidingView behavior="padding" style={styles.keyboardArea}>
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={[styles.content, contentStyle]}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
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
