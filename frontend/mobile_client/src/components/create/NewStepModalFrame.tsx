import React, { ReactNode, useState } from 'react'
import {
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'
import { EdgeInsets, useSafeAreaInsets } from 'react-native-safe-area-context'
import { Theme } from '../../constants/theme'
import { useIsKeyboardVisible } from '../../hooks/useIsKeyboardVisible'
import { useModalCloseRequest } from '../../hooks/useModalCloseRequest'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { KeyboardArea } from '../common/KeyboardArea'
import { createTestIds } from './createTestIds'

interface NewStepModalFrameProps {
  /** What a screen reader calls the modal */
  title: string
  isVisible: boolean
  onRequestClose: () => void
  header: ReactNode
  /** Stays above the keyboard, below the scrolling form. False when there is none. */
  footer: ReactNode
  /** Sheets and dialogs. iOS only shows them when they are inside this modal. */
  overlays: ReactNode
  children: ReactNode
}

interface FramePosition {
  /** Keeps the header below the status bar */
  headerInset: number
  /** The strip of the screen above the modal, which the keyboard's position includes */
  keyboardOffset: number
}

/**
 * iOS shows the modal as a sheet that starts below the status bar. Android and the
 * web show it over the whole screen, status bar included.
 */
const getFramePosition = (
  insets: EdgeInsets,
  windowHeight: number,
  modalHeight: number
): FramePosition => {
  if (Platform.OS === 'ios') {
    return { headerInset: 0, keyboardOffset: Math.max(windowHeight - modalHeight, 0) }
  }

  return { headerInset: insets.top, keyboardOffset: 0 }
}

export const NewStepModalFrame: React.FC<NewStepModalFrameProps> = ({
  title,
  isVisible,
  onRequestClose,
  header,
  footer,
  overlays,
  children,
}) => {
  const styles = useThemedStyles(createStyles)
  const insets = useSafeAreaInsets()
  const isReducedMotion = useReducedMotion()
  const isKeyboardVisible = useIsKeyboardVisible()
  const handleRequestClose = useModalCloseRequest(onRequestClose)
  const { height: windowHeight } = useWindowDimensions()
  const [modalHeight, setModalHeight] = useState(windowHeight)
  const { headerInset, keyboardOffset } = getFramePosition(insets, windowHeight, modalHeight)

  return (
    <Modal
      visible={isVisible}
      animationType={isReducedMotion ? 'none' : 'slide'}
      presentationStyle="pageSheet"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={handleRequestClose}
      accessibilityLabel={title}
    >
      <View
        testID={createTestIds.modal}
        onLayout={({ nativeEvent }) => setModalHeight(nativeEvent.layout.height)}
        style={[styles.modal, { paddingTop: headerInset }]}
      >
        <KeyboardArea
          keyboardVerticalOffset={keyboardOffset}
          style={styles.keyboardArea}
        >
          {header}
          <ScrollView
            style={styles.form}
            contentContainerStyle={styles.formContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
          {/* The open keyboard already covers the strip that the inset keeps free. */}
          <View style={{ paddingBottom: isKeyboardVisible ? 0 : insets.bottom }}>{footer}</View>
        </KeyboardArea>
      </View>
      {overlays}
    </Modal>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    modal: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    keyboardArea: {
      flex: 1,
    },
    form: {
      flex: 1,
    },
    formContent: {
      flexGrow: 1,
      paddingBottom: theme.spacing.xxl,
    },
  })
