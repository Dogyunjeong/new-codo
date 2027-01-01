import { AccessibilityInfo, Platform, View } from 'react-native'

const moveFocusInBrowser = (view: View) => view.focus()

const moveFocusOnPhone = (view: View) => AccessibilityInfo.sendAccessibilityEvent(view, 'focus')

/** Give the view `tabIndex={-1}`, or a browser can't focus it. */
export const moveFocusTo = (view: View): void => {
  // Browsers move the keyboard focus. Phones keep a separate focus for the screen reader.
  if (Platform.OS === 'web') {
    moveFocusInBrowser(view)
    return
  }

  moveFocusOnPhone(view)
}
