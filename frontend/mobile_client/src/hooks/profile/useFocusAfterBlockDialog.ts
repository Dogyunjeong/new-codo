import { useEffect, useRef } from 'react'
import type { View } from 'react-native'
import { moveFocusTo } from '../moveFocusTo'

/** Until the dialog has faded out, which takes 300 ms, it holds the focus. */
const DIALOG_GONE_AFTER_MS = 350

/**
 * Blocking and unblocking take away the button that opened the dialog, so the
 * focus has nowhere to return to. Give the returned ref to what takes the
 * button's place, with `tabIndex={-1}` so a browser can focus it.
 */
export const useFocusAfterBlockDialog = (takesFocus: boolean) => {
  const viewRef = useRef<View>(null)

  useEffect(() => {
    if (!takesFocus) {
      return
    }

    const timer = setTimeout(() => {
      if (viewRef.current) {
        moveFocusTo(viewRef.current)
      }
    }, DIALOG_GONE_AFTER_MS)

    return () => clearTimeout(timer)
  }, [takesFocus])

  return viewRef
}
