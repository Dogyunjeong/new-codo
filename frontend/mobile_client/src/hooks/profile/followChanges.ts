import { useCallback, useEffect, useRef } from 'react'
import { StepChange, useStepChanges } from '../feed/stepChanges'

export interface FollowChange {
  /** The person the signed-in user follows or unfollows */
  userId: string
  isFollowing: boolean
}

type FollowChangeListener = (followChange: FollowChange) => void

const followChangeListeners = new Set<FollowChangeListener>()

export const publishFollowChange = (followChange: FollowChange) => {
  followChangeListeners.forEach((notifyListener) => notifyListener(followChange))
}

/**
 * Runs `onFollowChange` when a follow button is tapped anywhere in the app, and
 * again with the old value when saving fails. One person can have a button on
 * several open screens, and all of them must show the same. It also runs when a
 * person is blocked, because that ends the follow.
 */
export const useOnFollowChange = (onFollowChange: FollowChangeListener) => {
  const latestCallbackRef = useRef(onFollowChange)

  useEffect(() => {
    latestCallbackRef.current = onFollowChange
  }, [onFollowChange])

  useEffect(() => {
    const notifyLatestCallback: FollowChangeListener = (followChange) =>
      latestCallbackRef.current(followChange)

    followChangeListeners.add(notifyLatestCallback)

    return () => {
      followChangeListeners.delete(notifyLatestCallback)
    }
  }, [])

  const notifyAboutBlock = useCallback((change: StepChange) => {
    if (change.type !== 'authorBlocked') {
      return
    }

    latestCallbackRef.current({ userId: change.userId, isFollowing: false })
  }, [])

  useStepChanges(notifyAboutBlock)
}
