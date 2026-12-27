import type { StepDetails } from '@base/shared-types'
import { useNavigation } from 'expo-router'
import { useCallback, useRef, useState } from 'react'
import { PostService } from '../../../services/PostService'
import { StepChange, useStepChanges } from '../stepChanges'

export type StepState =
  | { status: 'loading' }
  | { status: 'ready'; step: StepDetails }
  | { status: 'error' }
  | { status: 'notFound' }

type ApplyStepChange = (step: StepDetails) => StepDetails

const isPermissionDenied = (error: unknown): boolean =>
  error instanceof Error && 'code' in error && error.code === 'permission-denied'

const fetchStepState = async (stepId: string): Promise<StepState> => {
  try {
    const step = await PostService.getInstance().getStep(stepId)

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

const mergeLoadedState = (
  currentState: StepState,
  loadedState: StepState,
  changesDuringLoad: ApplyStepChange[],
): StepState => {
  // A load that started before the step was deleted must not bring it back.
  if (currentState.status === 'notFound') {
    return currentState
  }

  if (loadedState.status === 'error' && currentState.status === 'ready') {
    return currentState
  }

  if (loadedState.status !== 'ready') {
    return loadedState
  }

  // The shown step already has the changes, and the loaded one may or may not.
  if (currentState.status === 'ready' && changesDuringLoad.length > 0) {
    return currentState
  }

  const step = changesDuringLoad.reduce(
    (changedStep, applyChange) => applyChange(changedStep),
    loadedState.step,
  )

  return { status: 'ready', step }
}

const withoutStepOf = (currentState: StepState, blockedUserId: string): StepState => {
  if (currentState.status !== 'ready' || currentState.step.author.userId !== blockedUserId) {
    return currentState
  }

  return { status: 'notFound' }
}

const withoutQuoteOf =
  (username: string): ApplyStepChange =>
  (step) => {
    if (step.inspiredBy?.authorUsername !== username) {
      return step
    }

    return { ...step, inspiredBy: null }
  }

/** One step, kept equal to what the other screens show. */
export const useLoadedStep = (stepId: string) => {
  const navigation = useNavigation()
  const [stepState, setStepState] = useState<StepState>({ status: 'loading' })
  const changesDuringLoadRef = useRef<ApplyStepChange[]>([])

  /** Resolves to how the load ended. After a failure a step that is already shown stays. */
  const loadStep = useCallback(async (): Promise<StepState['status']> => {
    changesDuringLoadRef.current = []
    const loadedState = await fetchStepState(stepId)
    const changesDuringLoad = changesDuringLoadRef.current

    setStepState((currentState) => mergeLoadedState(currentState, loadedState, changesDuringLoad))

    return loadedState.status
  }, [stepId])

  const showStepLoading = useCallback(
    () =>
      setStepState((currentState) =>
        currentState.status === 'error' ? { status: 'loading' } : currentState,
      ),
    [],
  )

  const applyToShownStep = useCallback((applyChange: ApplyStepChange) => {
    changesDuringLoadRef.current = [...changesDuringLoadRef.current, applyChange]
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
          }

          return
        case 'deleted':
          if (change.stepId === stepId && !isScreenOpen) {
            setStepState({ status: 'notFound' })
          }

          return
        case 'authorBlocked':
          applyToShownStep(withoutQuoteOf(change.username))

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
