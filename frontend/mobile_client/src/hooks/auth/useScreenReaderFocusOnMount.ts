import { useEffect, useRef } from 'react'
import type { View } from 'react-native'
import { moveFocusTo } from '../moveFocusTo'

/** Moves the screen reader to a view that replaced the control it was on. Give the view `tabIndex={-1}`. */
export const useScreenReaderFocusOnMount = () => {
  const viewRef = useRef<View>(null)

  useEffect(() => {
    if (viewRef.current) {
      moveFocusTo(viewRef.current)
    }
  }, [])

  return viewRef
}
