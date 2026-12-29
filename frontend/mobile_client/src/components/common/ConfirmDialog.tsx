import React from 'react'
import { useTranslation } from 'react-i18next'
import { View } from 'react-native'
import { testIds } from '../../constants/testIds'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Button } from './Button'
import { createDialogButtonRowStyles } from './dialogButtonRowStyles'
import { useDialogButtonStyle } from './useDialogButtonStyle'
import { DialogFrame } from './DialogFrame'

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
  const buttonRowStyles = useThemedStyles(createDialogButtonRowStyles)
  const buttonStyle = useDialogButtonStyle()

  const handleDismiss = () => {
    if (isConfirming) {
      return
    }

    onCancel()
  }

  return (
    <DialogFrame
      isVisible={isVisible}
      title={title}
      message={message}
      onDismiss={handleDismiss}
      testID={testID}
    >
      <View style={buttonRowStyles.row}>
        <Button
          testID={testIds.common.cancelButton}
          title={cancelLabel ?? t('common.actions.cancel')}
          variant="outline"
          disabled={isConfirming}
          onPress={onCancel}
          style={buttonStyle}
        />
        <Button
          testID={testIds.common.confirmButton}
          title={confirmLabel}
          variant={isDestructive ? 'danger' : 'primary'}
          loading={isConfirming}
          onPress={onConfirm}
          style={buttonStyle}
        />
      </View>
    </DialogFrame>
  )
}
