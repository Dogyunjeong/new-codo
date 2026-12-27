import { useEffect, useRef } from 'react'
import type { ChangeChannel } from './changeChannel'

/**
 * Runs the latest `onChange` for as long as the screen is mounted. It subscribes
 * only once, so `onChange` may be a new function in every render.
 */
export const useOnChange = <Change>(
  { subscribe }: ChangeChannel<Change>,
  onChange: (change: Change) => void,
): void => {
  const latestCallbackRef = useRef(onChange)

  useEffect(() => {
    latestCallbackRef.current = onChange
  }, [onChange])

  useEffect(() => subscribe((change) => latestCallbackRef.current(change)), [subscribe])
}
