import { Keyboard, Platform } from 'react-native'
import { getModalCloseAction } from './getModalCloseAction'
import { useIsKeyboardVisible } from './useIsKeyboardVisible'

/** What a modal passes to `onRequestClose` when it holds a text field. */
export const useModalCloseRequest = (onClose: () => void) => {
  const isKeyboardVisible = useIsKeyboardVisible()

  return () => {
    if (getModalCloseAction(Platform.OS, isKeyboardVisible) === 'closeKeyboard') {
      Keyboard.dismiss()
      return
    }

    onClose()
  }
}
