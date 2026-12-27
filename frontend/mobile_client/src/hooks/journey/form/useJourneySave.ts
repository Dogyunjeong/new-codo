import { useCallback, useEffect, useRef, useState } from 'react'
import { failWhenTooSlow } from './failWhenTooSlow'
import { hasChangedJourneyFields, JourneyFormValues } from './journeyFormValues'
import { createJourneySaver, SavedJourney } from './journeySaver'

type JourneySaveState =
  | { status: 'idle' }
  | { status: 'saving' }
  | { status: 'failed' }
  | { status: 'saved'; journeyId: string }

const SAVE_TIMEOUT_MS = 15_000

/**
 * `savedJourney` is the journey being edited; without it the first save creates one.
 *
 * Without a connection a Firestore write neither succeeds nor fails: it waits and
 * is sent later. So a save that takes too long is reported as failed, and when it
 * does arrive later the form continues as after any other save.
 */
export const useJourneySave = (currentValues: JourneyFormValues, savedJourney?: SavedJourney) => {
  const [journeySaver] = useState(() => createJourneySaver(savedJourney))
  const [saveState, setSaveState] = useState<JourneySaveState>({ status: 'idle' })
  // Two quick taps come before the next render, so the state alone can't stop the second.
  const isSaveStartedRef = useRef(false)
  const currentValuesRef = useRef(currentValues)

  useEffect(() => {
    currentValuesRef.current = currentValues
  }, [currentValues])

  const finishSave = (journeyId: string, writtenValues: JourneyFormValues) => {
    // After a late save the person may have typed on; that still needs saving.
    if (hasChangedJourneyFields(writtenValues, currentValuesRef.current)) {
      return
    }

    // The save stays "started": a tap while the screen closes must not save again.
    isSaveStartedRef.current = true
    setSaveState({ status: 'saved', journeyId })
  }

  const saveJourney = async () => {
    if (isSaveStartedRef.current) {
      return
    }

    isSaveStartedRef.current = true
    setSaveState({ status: 'saving' })
    const write = journeySaver
      .save(currentValues)
      .then((journeyId) => finishSave(journeyId, currentValues))

    try {
      await failWhenTooSlow(write, SAVE_TIMEOUT_MS)
    } catch {
      isSaveStartedRef.current = false
      setSaveState({ status: 'failed' })
    }
  }

  const hideSaveFailure = useCallback(() => setSaveState({ status: 'idle' }), [])

  return {
    saveJourney,
    hideSaveFailure,
    isSaveFailed: saveState.status === 'failed',
    isJourneySaved: saveState.status === 'saved',
    /** Stays true after a success, until the screen has closed. */
    isFormLocked: saveState.status === 'saving' || saveState.status === 'saved',
    savedJourneyId: saveState.status === 'saved' ? saveState.journeyId : undefined,
  }
}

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
