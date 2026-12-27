import { useRef, useState } from 'react'

interface UseDialogConfirmationOptions {
  isDialogVisible: boolean
  /** Tells the person itself when it fails, and resolves to whether it worked. */
  runConfirmedAction: () => Promise<boolean>
  closeDialog: () => void
  onSucceeded?: () => void
}

/** Runs what a dialog asks about once, however often its button is pressed, and then closes it. */
export const useDialogConfirmation = ({
  isDialogVisible,
  runConfirmedAction,
  closeDialog,
  onSucceeded,
}: UseDialogConfirmationOptions) => {
  const isConfirmingRef = useRef(false)
  const [isConfirming, setIsConfirming] = useState(false)

  const confirm = async () => {
    // A second press can come before the button is disabled, or while the dialog fades out.
    if (!isDialogVisible || isConfirmingRef.current) {
      return
    }

    isConfirmingRef.current = true
    setIsConfirming(true)
    const hasSucceeded = await runConfirmedAction()
    isConfirmingRef.current = false
    setIsConfirming(false)
    // Also after a failure: the toast that explains it would be behind the dialog.
    closeDialog()

    if (hasSucceeded) {
      onSucceeded?.()
    }
  }

  return { isConfirming, confirm }
}
