import { useEffect, useRef } from 'react'

type ProfileChangeListener = () => void

const profileChangeListeners = new Set<ProfileChangeListener>()

/** Call after a profile, a follow or a journey was saved, so open profile screens reload. */
export const notifyProfileChanged = () => {
  profileChangeListeners.forEach((notifyListener) => notifyListener())
}

/** Runs `onProfileChanged` after each saved change, for as long as the screen is mounted. */
export const useOnProfileChanged = (onProfileChanged: () => void) => {
  const latestCallbackRef = useRef(onProfileChanged)

  useEffect(() => {
    latestCallbackRef.current = onProfileChanged
  }, [onProfileChanged])

  useEffect(() => {
    const notifyLatestCallback = () => latestCallbackRef.current()

    profileChangeListeners.add(notifyLatestCallback)

    return () => {
      profileChangeListeners.delete(notifyLatestCallback)
    }
  }, [])
}
