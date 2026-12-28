import type { RefObject } from 'react'
import { Platform, TextInput } from 'react-native'

/** Long enough for Android to hand the keyboard over to the window of the modal */
const ANDROID_WINDOW_FOCUS_DELAY = 300

/**
 * For the `onShow` of a modal. Android calls it when the modal is drawn, a moment before the
 * modal's window has the focus, and opens no keyboard for a field that is focused until then.
 */
export const focusFieldInShownModal = (inputRef: RefObject<TextInput | null>) => {
  const focusField = () => inputRef.current?.focus()

  if (Platform.OS === 'android') {
    setTimeout(focusField, ANDROID_WINDOW_FOCUS_DELAY)
    return
  }

  focusField()
}
