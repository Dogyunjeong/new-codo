import { useEffect, useState } from 'react'
import { Keyboard, KeyboardEventName, Platform } from 'react-native'

interface KeyboardEvents {
  showEvent: KeyboardEventName
  hideEvent: KeyboardEventName
}

/**
 * iOS tells before the keyboard moves, so the layout can move along with it.
 * Android only tells once the keyboard has moved.
 */
const getKeyboardEvents = (): KeyboardEvents => {
  if (Platform.OS === 'ios') {
    return { showEvent: 'keyboardWillShow', hideEvent: 'keyboardWillHide' }
  }

  return { showEvent: 'keyboardDidShow', hideEvent: 'keyboardDidHide' }
}

/** Whether the on-screen keyboard is open */
export const useIsKeyboardVisible = (): boolean => {
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(() => Keyboard.isVisible())

  useEffect(() => {
    const { showEvent, hideEvent } = getKeyboardEvents()
    const showSubscription = Keyboard.addListener(showEvent, () => setIsKeyboardVisible(true))
    const hideSubscription = Keyboard.addListener(hideEvent, () => setIsKeyboardVisible(false))

    return () => {
      showSubscription.remove()
      hideSubscription.remove()
    }
  }, [])

  return isKeyboardVisible
}
