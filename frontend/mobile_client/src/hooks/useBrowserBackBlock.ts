import { useEffect } from 'react'
import { Platform } from 'react-native'
import { blockBrowserBack } from './browserBackBlocking'

/** Keeps the browser's back button from leaving the screen. Phones have no such button. */
export const useBrowserBackBlock = (isBlocked: boolean) => {
  useEffect(() => {
    if (!isBlocked || Platform.OS !== 'web') {
      return
    }

    return blockBrowserBack()
  }, [isBlocked])
}
