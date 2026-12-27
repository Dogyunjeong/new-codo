import { useEffect, useRef } from 'react'
import { AccessibilityInfo, Platform, View } from 'react-native'

const focusOnWeb = (view: View) => view.focus()

const focusOnPhone = (view: View) => AccessibilityInfo.sendAccessibilityEvent(view, 'focus')

/** Moves the screen reader to a view that replaced the control it was on. Give the view `tabIndex={-1}`. */
export const useScreenReaderFocusOnMount = () => {
  const viewRef = useRef<View>(null)

  useEffect(() => {
    if (!viewRef.current) {
      return
    }

    // Browsers move the keyboard focus. Phones keep a separate focus for the screen reader.
    if (Platform.OS === 'web') {
      focusOnWeb(viewRef.current)
      return
    }

    focusOnPhone(viewRef.current)
  }, [])

  return viewRef
}
