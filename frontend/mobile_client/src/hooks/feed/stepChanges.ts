import type { StepDetails } from '@base/shared-types'
import { useEffect } from 'react'

export type StepChange =
  | {
      type: 'updated'
      stepId: string
      /** Gets the step as each screen has it, so counts change relative to what is shown. */
      applyChange: (step: StepDetails) => StepDetails
    }
  | { type: 'deleted'; stepId: string }
  /** Everything from this person leaves the screen: steps, comments and quotes, which only know the username. */
  | { type: 'authorBlocked'; userId: string; username: string }

type StepChangeListener = (change: StepChange) => void

const stepChangeListeners = new Set<StepChangeListener>()

/** Tells every open screen that shows the step, so Home and step detail always agree. */
export const publishStepChange = (change: StepChange): void => {
  stepChangeListeners.forEach((listener) => listener(change))
}

/** `onStepChange` must be stable: a new function subscribes again. */
export const useStepChanges = (onStepChange: StepChangeListener): void => {
  useEffect(() => {
    stepChangeListeners.add(onStepChange)

    return () => {
      stepChangeListeners.delete(onStepChange)
    }
  }, [onStepChange])
}
