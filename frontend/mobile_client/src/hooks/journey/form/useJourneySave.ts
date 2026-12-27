import { useCallback, useEffect, useRef, useState } from 'react'
import { failWhenTooSlow } from '../failWhenTooSlow'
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
 * does arrive later the form continues as after any other save. Someone who leaves
 * the form instead has to call `undoSaves`.
 */
export const useJourneySave = (currentValues: JourneyFormValues, savedJourney?: SavedJourney) => {
  const [journeySaver] = useState(() => createJourneySaver(savedJourney))
  const [saveState, setSaveState] = useState<JourneySaveState>({ status: 'idle' })
  const [hasFailedSave, setHasFailedSave] = useState(false)
  // Two quick taps come before the next render, so the state alone can't stop the second.
  const isSaveStartedRef = useRef(false)
  const latestSaveNumberRef = useRef(0)
  const currentValuesRef = useRef(currentValues)

  useEffect(() => {
    currentValuesRef.current = currentValues
  }, [currentValues])

  const finishSave = (saveNumber: number, journeyId: string, writtenValues: JourneyFormValues) => {
    // A newer save still waits behind this late one and may store other values.
    if (saveNumber !== latestSaveNumberRef.current) {
      return
    }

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
    latestSaveNumberRef.current += 1
    const saveNumber = latestSaveNumberRef.current
    setSaveState({ status: 'saving' })
    const write = journeySaver
      .save(currentValues)
      .then((journeyId) => finishSave(saveNumber, journeyId, currentValues))

    try {
      await failWhenTooSlow(write, SAVE_TIMEOUT_MS)
    } catch {
      isSaveStartedRef.current = false
      setHasFailedSave(true)
      setSaveState({ status: 'failed' })
    }
  }

  /** For leaving without saving. The undo goes on after the form is gone. */
  const undoSaves = () => {
    // While the screen closes, no tap may save again and no late save may finish the form.
    isSaveStartedRef.current = true
    latestSaveNumberRef.current += 1
    journeySaver.undoSaves()
  }

  const hideSaveFailure = useCallback(() => setSaveState({ status: 'idle' }), [])

  return {
    saveJourney,
    undoSaves,
    hideSaveFailure,
    /**
     * Stays true after a failure, because that save may still arrive. Until another
     * save succeeds, nobody knows if the stored values are the ones in the form.
     */
    hasFailedSave,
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
