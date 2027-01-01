import { useNavigation } from 'expo-router'
import { useCallback, useRef, useState } from 'react'
import { PostService } from '../../../services/PostService'
import { isPermissionDenied } from '../../isPermissionDenied'
import { useLoadTracker } from '../../loading/useLoadTracker'
import { StepChange, useStepChanges } from '../stepChanges'
import { withoutQuoteOf } from '../stepValues'
import {
  ApplyStepChange,
  mergeLoadedState,
  StepState,
  withChangedStepAround,
  withoutDeletedStepAround,
  withoutPersonAroundStep,
  withoutStepOf,
} from './stepState'

const fetchStepState = async (stepId: string): Promise<StepState> => {
  try {
    const step = await PostService.getInstance().getStepWithNeighbors(stepId)

    if (!step) {
      return { status: 'notFound' }
    }

    return { status: 'ready', step }
  } catch (error) {
    // The step became private, which looks the same to a visitor as a deleted one.
    if (isPermissionDenied(error)) {
      return { status: 'notFound' }
    }

    return { status: 'error' }
  }
}

/** One step and what is around it, kept equal to what the other screens show. */
export const useLoadedStep = (stepId: string) => {
  const navigation = useNavigation()
  const [stepState, setStepState] = useState<StepState>({ status: 'loading' })
  const appliedChangesRef = useRef<ApplyStepChange[]>([])
  const loadTracker = useLoadTracker()

  /** Resolves to how the load ended. After a failure a step that is already shown stays. */
  const loadStep = useCallback(async (): Promise<StepState['status']> => {
    const isLatestLoad = loadTracker.startLoad()
    const changesBeforeLoadCount = appliedChangesRef.current.length
    const loadedState = await fetchStepState(stepId)
    const changesDuringLoad = appliedChangesRef.current.slice(changesBeforeLoadCount)

    // An older load must not replace what a newer one brought.
    if (isLatestLoad()) {
      setStepState((currentState) => mergeLoadedState(currentState, loadedState, changesDuringLoad))
    }

    return loadedState.status
  }, [loadTracker, stepId])

  const showStepLoading = useCallback(
    () =>
      setStepState((currentState) =>
        currentState.status === 'error' ? { status: 'loading' } : currentState,
      ),
    [],
  )

  const applyToShownStep = useCallback((applyChange: ApplyStepChange) => {
    appliedChangesRef.current = [...appliedChangesRef.current, applyChange]
    setStepState((currentState) => {
      if (currentState.status !== 'ready') {
        return currentState
      }

      return { status: 'ready', step: applyChange(currentState.step) }
    })
  }, [])

  const handleStepChange = useCallback(
    (change: StepChange) => {
      // The open screen, where the step was deleted or its author blocked, goes back by itself and must
      // not flash the notice on its way.
      const isScreenOpen = navigation.isFocused()

      switch (change.type) {
        case 'updated':
          if (change.stepId === stepId) {
            applyToShownStep(change.applyChange)
            return
          }

          applyToShownStep((step) =>
            withChangedStepAround(step, change.stepId, change.applyChange),
          )
          return
        case 'deleted':
          if (change.stepId !== stepId) {
            applyToShownStep((step) => withoutDeletedStepAround(step, change.stepId))

            return
          }

          if (!isScreenOpen) {
            setStepState({ status: 'notFound' })
          }

          return
        case 'authorBlocked':
          applyToShownStep((step) =>
            withoutPersonAroundStep(withoutQuoteOf(step, change.username), change.userId),
          )

          if (!isScreenOpen) {
            setStepState((currentState) => withoutStepOf(currentState, change.userId))
          }
      }
    },
    [applyToShownStep, navigation, stepId],
  )

  useStepChanges(handleStepChange)

  return { stepState, loadStep, showStepLoading }
}
