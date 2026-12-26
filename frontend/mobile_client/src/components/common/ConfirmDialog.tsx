import React from 'react'
import { useTranslation } from 'react-i18next'
import { Modal, StyleSheet, Text, View } from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'
import { testIds } from '../../constants/testIds'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Button } from './Button'
import { ModalBackdrop } from './ModalBackdrop'

export interface ConfirmDialogProps {
  isVisible: boolean
  title: string
  message?: string
  confirmLabel: string
  cancelLabel?: string
  isDestructive?: boolean
  /** Shows a spinner on the confirm button and keeps the dialog open. */
  isConfirming?: boolean
  onConfirm: () => void
  onCancel: () => void
  testID?: string
}

/**
 * iOS shows one modal at a time. To confirm something from inside a BottomSheet,
 * render this dialog among the sheet's children, not next to the sheet.
 */
export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isVisible,
  title,
  message,
  confirmLabel,
  cancelLabel,
  isDestructive = false,
  isConfirming = false,
  onConfirm,
  onCancel,
  testID = testIds.common.confirmDialog,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const isReducedMotion = useReducedMotion()

  const handleCancel = () => {
    if (isConfirming) {
      return
    }

    onCancel()
  }

  return (
    <Modal
      visible={isVisible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType={isReducedMotion ? 'none' : 'fade'}
      onRequestClose={handleCancel}
      accessibilityLabel={title}
    >
      <View style={styles.screen}>
        <View
          testID={testID}
          accessibilityViewIsModal
          onAccessibilityEscape={handleCancel}
          style={styles.dialog}
        >
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
          {message && <Text style={styles.message}>{message}</Text>}
          <View style={styles.buttons}>
            <Button
              testID={testIds.common.cancelButton}
              title={cancelLabel ?? t('common.actions.cancel')}
              variant="outline"
              disabled={isConfirming}
              onPress={onCancel}
              style={styles.button}
            />
            <Button
              testID={testIds.common.confirmButton}
              title={confirmLabel}
              variant={isDestructive ? 'danger' : 'primary'}
              loading={isConfirming}
              onPress={onConfirm}
              style={styles.button}
            />
          </View>
        </View>
        <ModalBackdrop onPress={handleCancel} />
      </View>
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
    message: {
      ...theme.typography.body,
      marginTop: theme.spacing.sm,
      textAlign: 'center',
      color: theme.colors.secondaryText,
    },
    // Long labels move the second button to its own line.
    buttons: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.md,
      marginTop: theme.spacing.xxl,
    },
    button: {
      flexGrow: 1,
      flexBasis: 110,
    },
  })
