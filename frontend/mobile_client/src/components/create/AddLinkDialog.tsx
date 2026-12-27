import React, { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { TextInput } from 'react-native'
import { DialogFrame } from '../common/DialogFrame'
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
  const inputRef = useRef<TextInput>(null)

  return (
    <DialogFrame
      isVisible={isVisible}
      title={t('create.link.title')}
      isAvoidingKeyboard
      // Android opens no keyboard for a field that gets the focus before the modal is on screen.
      onShow={() => inputRef.current?.focus()}
      onDismiss={onCancel}
      testID={createTestIds.linkDialog}
    >
      {/* Mounted only while the dialog is open, so it always starts from the current link. */}
      <AddLinkForm
        initialLinkUrl={initialLinkUrl}
        inputRef={inputRef}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    </DialogFrame>
  )
}
