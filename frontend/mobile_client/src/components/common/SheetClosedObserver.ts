import { useEffect, useRef } from 'react'

interface SheetClosedObserverProps {
  onClosed: () => void
}

/**
 * Put it among the children of a BottomSheet to hear when the sheet is really
 * gone. A Modal removes its children only after its closing animation, on iOS
 * when the system reports the end of it.
 */
export const SheetClosedObserver = ({ onClosed }: SheetClosedObserverProps): null => {
  const latestOnClosedRef = useRef(onClosed)

  useEffect(() => {
    latestOnClosedRef.current = onClosed
  }, [onClosed])

  useEffect(() => () => latestOnClosedRef.current(), [])

  return null
}
