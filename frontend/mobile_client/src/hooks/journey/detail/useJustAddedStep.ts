import type { JourneyLineStep } from '@base/shared-types'
import { useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react'
import { useAddStepModal } from '../../../contexts/AddStepModalContext'
import { getLastShownStepId, markStepShown, subscribeToShownStep } from './shownCreatedStep'

/** The step the reader just added to this journey, until they leave the page. */
export const useJustAddedStep = (
  journeyId: string,
  steps: JourneyLineStep[],
  reload: () => Promise<void>,
) => {
  const { lastCreatedStep } = useAddStepModal()
  const lastShownStepId = useSyncExternalStore(
    subscribeToShownStep,
    getLastShownStepId,
    getLastShownStepId,
  )
  const isNewHere =
    lastCreatedStep?.journeyId === journeyId && lastCreatedStep.stepId !== lastShownStepId
  const newStepId = isNewHere ? lastCreatedStep.stepId : null
  const justAddedStepId = steps.find(({ id }) => id === newStepId)?.id ?? null

  // The page itself reloads for steps created while it is open.
  const stepIdAddedBeforeOpeningRef = useRef(newStepId)

  useEffect(() => {
    const addedStepId = stepIdAddedBeforeOpeningRef.current
    stepIdAddedBeforeOpeningRef.current = null

    if (!addedStepId || steps.some(({ id }) => id === addedStepId)) {
      return
    }

    void reload()
  }, [reload, steps])

  useFocusEffect(
    useCallback(() => {
      if (!justAddedStepId) {
        return undefined
      }

      return () => markStepShown(justAddedStepId)
    }, [justAddedStepId]),
  )

  return {
    justAddedStepId,
    isJustAddedFirstStep: justAddedStepId !== null && steps.length === 1,
  }
}
