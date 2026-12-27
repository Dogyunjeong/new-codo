import { useNavigation } from 'expo-router'
import { useEffect, useRef } from 'react'

/** Calls back when the person comes back to the screen, but not when it first opens. */
export const useScreenReturn = (onScreenReturn: () => void): void => {
  const navigation = useNavigation()
  const isScreenLeft = useRef(false)

  useEffect(() => {
    const stopListeningToBlur = navigation.addListener('blur', () => {
      isScreenLeft.current = true
    })
    const stopListeningToFocus = navigation.addListener('focus', () => {
      if (!isScreenLeft.current) {
        return
      }

      isScreenLeft.current = false
      onScreenReturn()
    })

    return () => {
      stopListeningToBlur()
      stopListeningToFocus()
    }
  }, [navigation, onScreenReturn])
}
