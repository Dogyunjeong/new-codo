import type { KeyboardEventName } from 'react-native'

interface KeyboardEvents {
  showEvents: KeyboardEventName[]
  hideEvents: KeyboardEventName[]
}

/**
 * iOS tells before the keyboard moves, so the layout can move along with it. It tells once more
 * afterwards, for what appeared while the keyboard was moving and missed the first event.
 * Android only tells once the keyboard has moved.
 */
export const getKeyboardEvents = (os: string): KeyboardEvents => {
  if (os === 'ios') {
    return {
      showEvents: ['keyboardWillShow', 'keyboardDidShow'],
      hideEvents: ['keyboardWillHide', 'keyboardDidHide'],
    }
  }

  return { showEvents: ['keyboardDidShow'], hideEvents: ['keyboardDidHide'] }
}
