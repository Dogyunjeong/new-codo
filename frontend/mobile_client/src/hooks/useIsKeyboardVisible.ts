import { useEffect, useState } from 'react'
import { Keyboard, Platform } from 'react-native'
import { getKeyboardEvents } from './keyboardEvents'

/** Whether the on-screen keyboard is open */
export const useIsKeyboardVisible = (): boolean => {
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(() => Keyboard.isVisible())

  useEffect(() => {
    const { showEvents, hideEvents } = getKeyboardEvents(Platform.OS)
    const subscriptions = [
      ...showEvents.map((event) => Keyboard.addListener(event, () => setIsKeyboardVisible(true))),
      ...hideEvents.map((event) => Keyboard.addListener(event, () => setIsKeyboardVisible(false))),
    ]

    return () => subscriptions.forEach((subscription) => subscription.remove())
  }, [])

  return isKeyboardVisible
}
