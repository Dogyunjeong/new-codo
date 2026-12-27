import React, { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { KeyboardAvoidingView, Modal, StyleSheet, Text, TextInput, View } from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { ModalBackdrop } from '../common/ModalBackdrop'
import { AddLinkForm } from './AddLinkForm'
import { createTestIds } from './createTestIds'

interface AddLinkDialogProps {
  isVisible: boolean
  /** The link the step already has; confirming replaces it. */
  initialLinkUrl: string | null
  onConfirm: (linkUrl: string) => void
  onCancel: () => void
}

/**
 * iOS shows one modal at a time, so render this dialog among the New Step
 * modal's children, not next to that modal.
 */
export const AddLinkDialog: React.FC<AddLinkDialogProps> = ({
  isVisible,
  initialLinkUrl,
  onConfirm,
  onCancel,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const isReducedMotion = useReducedMotion()
  const inputRef = useRef<TextInput>(null)

  return (
    <Modal
      visible={isVisible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType={isReducedMotion ? 'none' : 'fade'}
      // Android opens no keyboard for a field that gets the focus before the modal is on screen.
      onShow={() => inputRef.current?.focus()}
      onRequestClose={() => onCancel()}
      accessibilityLabel={t('create.link.title')}
    >
      <KeyboardAvoidingView behavior="padding" style={styles.screen}>
        <View
          testID={createTestIds.linkDialog}
          accessibilityViewIsModal
          onAccessibilityEscape={() => onCancel()}
          style={styles.dialog}
        >
          <Text accessibilityRole="header" style={styles.title}>
            {t('create.link.title')}
          </Text>
          {/* Mounted only while the dialog is open, so it always starts from the current link. */}
          <AddLinkForm
            initialLinkUrl={initialLinkUrl}
            inputRef={inputRef}
            onConfirm={onConfirm}
            onCancel={onCancel}
          />
        </View>
        <ModalBackdrop onPress={onCancel} />
      </KeyboardAvoidingView>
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
      backgroundColor: theme.colors.background,
    },
    title: {
      ...theme.typography.screenHeader,
      textAlign: 'center',
      color: theme.colors.primaryText,
    },
  })
