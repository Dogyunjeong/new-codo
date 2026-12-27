import { useEffect, useRef } from 'react'
import { useAddStepModal } from '../../contexts/AddStepModalContext'

/** Calls back after a new step is saved, but not for the steps saved before the screen opened. */
export const useStepCreated = (onStepCreated: () => void): void => {
  const { createdStepsCount } = useAddStepModal()
  const handledStepsCount = useRef(createdStepsCount)

  useEffect(() => {
    if (handledStepsCount.current === createdStepsCount) {
      return
    }

    handledStepsCount.current = createdStepsCount
    onStepCreated()
  }, [createdStepsCount, onStepCreated])
}
