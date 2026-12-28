import type { StepDetails } from '@base/shared-types'
import { useEffect } from 'react'
import { createChangeChannel } from '../changes/changeChannel'

export type StepChange =
  | {
      type: 'updated'
      stepId: string
      /**
       * Gets the step as each screen has it, so counts change relative to what is shown, and
       * keeps what that screen's kind of step has on top of `StepDetails`.
       */
      applyChange: <Step extends StepDetails>(step: Step) => Step
    }
  | { type: 'deleted'; stepId: string }
  /** Everything from this person leaves the screen: steps, comments and quotes, which only know the username. */
  | { type: 'authorBlocked'; userId: string; username: string }

/** Outside this file only for `useOnChange`; screens use the two functions below. */
export const stepChangeChannel = createChangeChannel<StepChange>()

/** Tells every open screen that shows the step, so Home and step detail always agree. */
export const publishStepChange = (change: StepChange): void => stepChangeChannel.publish(change)

/** `onStepChange` must be stable: a new function subscribes again. */
export const useStepChanges = (onStepChange: (change: StepChange) => void): void => {
  useEffect(() => stepChangeChannel.subscribe(onStepChange), [onStepChange])
}
