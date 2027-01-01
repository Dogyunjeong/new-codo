import React, { PropsWithChildren } from 'react'
import { Modal, StyleSheet, Text, View } from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'
import { Theme } from '../../constants/theme'
import { useModalCloseRequest } from '../../hooks/useModalCloseRequest'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { KeyboardArea } from './KeyboardArea'
import { ModalBackdrop } from './ModalBackdrop'

interface DialogScreenProps extends PropsWithChildren {
  isAvoidingKeyboard: boolean
}

interface DialogFrameProps extends PropsWithChildren {
  isVisible: boolean
  title: string
  message?: string
  /** For a dialog with a text field */
  isAvoidingKeyboard?: boolean
  onShow?: () => void
  /** Android's back button, the VoiceOver escape gesture or a press beside the dialog */
  onDismiss: () => void
  testID: string
}

/** Centres the dialog on the screen, or on what the keyboard leaves of it. */
const DialogScreen: React.FC<DialogScreenProps> = ({ isAvoidingKeyboard, children }) => {
  const styles = useThemedStyles(createStyles)

  if (isAvoidingKeyboard) {
    return (
      <KeyboardArea style={styles.screen}>
        {children}
      </KeyboardArea>
    )
  }

  return <View style={styles.screen}>{children}</View>
}

/** The box, title and dimmed background shared by every dialog. */
export const DialogFrame: React.FC<DialogFrameProps> = ({
  isVisible,
  title,
  message,
  isAvoidingKeyboard = false,
  onShow,
  onDismiss,
  testID,
  children,
}) => {
  const styles = useThemedStyles(createStyles)
  const isReducedMotion = useReducedMotion()
  const handleRequestClose = useModalCloseRequest(onDismiss)

  return (
    <Modal
      visible={isVisible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType={isReducedMotion ? 'none' : 'fade'}
      onShow={onShow}
      onRequestClose={handleRequestClose}
      accessibilityLabel={title}
    >
      <DialogScreen isAvoidingKeyboard={isAvoidingKeyboard}>
        <View
          testID={testID}
          accessibilityViewIsModal
          onAccessibilityEscape={() => onDismiss()}
          style={styles.dialog}
        >
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
          {message && <Text style={styles.message}>{message}</Text>}
          {children}
        </View>
        <ModalBackdrop onPress={onDismiss} />
      </DialogScreen>
    </Modal>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: theme.spacing.xxxl,
    },
    dialog: {
      width: '100%',
      maxWidth: 400,
      padding: theme.spacing.xxl,
      borderRadius: theme.borderRadius.xxl,
      backgroundColor: theme.colors.sheet,
    },
    title: {
      ...theme.typography.screenHeader,
      textAlign: 'center',
      color: theme.colors.primaryText,
    },
    message: {
      ...theme.typography.body,
      marginTop: theme.spacing.sm,
      textAlign: 'center',
      color: theme.colors.secondaryText,
    },
  })
