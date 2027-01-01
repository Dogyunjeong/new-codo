import { useEffect } from 'react'
import { getSignedInUserId } from '../../profile/signedInUserId'
import { undoUnfinishedStepSharing } from './undoUnfinishedStepSharing'

/** When someone signs in, makes the steps private whose sharing failed before the app was closed. */
export const useUndoUnfinishedStepSharing = (isAuthenticated: boolean): void => {
  const userId = getSignedInUserId()

  useEffect(() => {
    if (!isAuthenticated || !userId) {
      return
    }

    // The notes stay on the device, so the next start tries again.
    undoUnfinishedStepSharing(userId).catch(() => undefined)
  }, [isAuthenticated, userId])
}
