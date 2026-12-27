import { useEffect, useRef } from 'react'

type UnblockListener = (unblockedUserId: string) => void

const unblockListeners = new Set<UnblockListener>()

export const publishPersonUnblocked = (unblockedUserId: string) => {
  unblockListeners.forEach((notifyListener) => notifyListener(unblockedUserId))
}

/**
 * Runs `onPersonUnblocked` after someone was unblocked anywhere in the app, so
 * open screens show that person again. Blocking is the `authorBlocked` change
 * of `useStepChanges`.
 */
export const useOnPersonUnblocked = (onPersonUnblocked: UnblockListener) => {
  const latestCallbackRef = useRef(onPersonUnblocked)

  useEffect(() => {
    latestCallbackRef.current = onPersonUnblocked
  }, [onPersonUnblocked])

  useEffect(() => {
    const notifyLatestCallback: UnblockListener = (unblockedUserId) =>
      latestCallbackRef.current(unblockedUserId)

    unblockListeners.add(notifyLatestCallback)

    return () => {
      unblockListeners.delete(notifyLatestCallback)
    }
  }, [])
}
