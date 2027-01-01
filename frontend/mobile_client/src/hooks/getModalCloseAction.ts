/**
 * Android's Back button also reaches the modal when it is pressed to close the keyboard, so that
 * press must not close the modal. On iOS the request comes from swiping the modal away, which
 * is meant for the modal with the keyboard open too.
 */
export const getModalCloseAction = (
  os: string,
  isKeyboardVisible: boolean
): 'closeKeyboard' | 'closeModal' => {
  if (os === 'android' && isKeyboardVisible) {
    return 'closeKeyboard'
  }

  return 'closeModal'
}
