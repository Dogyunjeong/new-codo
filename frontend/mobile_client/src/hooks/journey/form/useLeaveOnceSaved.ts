import { useEffect, useRef } from 'react'

/**
 * Leaves the screen in an effect, one render after the save, when the
 * unsaved-changes guard is already off. Call it after that guard.
 */
export const useLeaveOnceSaved = (
  savedJourneyId: string | undefined,
  onSaved: (journeyId: string) => void
) => {
  const hasLeftRef = useRef(false)

  useEffect(() => {
    if (savedJourneyId === undefined || hasLeftRef.current) {
      return
    }

    hasLeftRef.current = true
    onSaved(savedJourneyId)
  }, [savedJourneyId, onSaved])
}
