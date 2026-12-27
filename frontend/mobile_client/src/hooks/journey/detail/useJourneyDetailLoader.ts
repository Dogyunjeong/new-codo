import { useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useAddStepModal } from '../../../contexts/AddStepModalContext'
import { JourneyDetail, loadJourneyDetail } from './loadJourneyDetail'

export type JourneyDetailState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'notAvailable' }
  | { status: 'ready'; detail: JourneyDetail }

/** `outdated`: a newer load started, or the person left the screen. */
type LoadResult = 'loaded' | 'failed' | 'outdated'

interface JourneyDetailLoaderOptions {
  journeyId: string
  viewerId: string | undefined
  /** Called when a load starts; the function it returns, once the new data is shown. Must be stable. */
  onLoadStart: () => () => void
}

const toLoadedState = (detail: JourneyDetail | null): JourneyDetailState => {
  if (!detail) {
    return { status: 'notAvailable' }
  }

  return { status: 'ready', detail }
}

/** A failed reload keeps the journey that is already on screen. */
const toFailedState = (state: JourneyDetailState): JourneyDetailState => {
  if (state.status === 'ready') {
    return state
  }

  return { status: 'error' }
}

const withoutStep = (state: JourneyDetailState, stepId: string): JourneyDetailState => {
  if (state.status !== 'ready') {
    return state
  }

  const steps = state.detail.steps.filter((step) => step.id !== stepId)
  return { status: 'ready', detail: { ...state.detail, steps } }
}

/** Loads the journey on every visit and after every new step. Only the first load shows as loading. */
export const useJourneyDetailLoader = ({
  journeyId,
  viewerId,
  onLoadStart,
}: JourneyDetailLoaderOptions) => {
  const { createdStepsCount } = useAddStepModal()
  const [state, setState] = useState<JourneyDetailState>({ status: 'loading' })
  const latestLoadNumberRef = useRef(0)
  const loadedStepsCountRef = useRef(createdStepsCount)

  const load = useCallback(async (): Promise<LoadResult> => {
    const loadNumber = latestLoadNumberRef.current + 1
    latestLoadNumberRef.current = loadNumber
    const isOutdated = () => loadNumber !== latestLoadNumberRef.current
    const handleLoaded = onLoadStart()

    try {
      const detail = await loadJourneyDetail(journeyId, viewerId)

      if (isOutdated()) {
        return 'outdated'
      }

      handleLoaded()
      setState(toLoadedState(detail))
      return 'loaded'
    } catch {
      if (isOutdated()) {
        return 'outdated'
      }

      setState(toFailedState)
      return 'failed'
    }
  }, [journeyId, onLoadStart, viewerId])

  useFocusEffect(
    useCallback(() => {
      load()

      return () => {
        latestLoadNumberRef.current += 1
      }
    }, [load]),
  )

  useEffect(() => {
    if (loadedStepsCountRef.current === createdStepsCount) {
      return
    }

    loadedStepsCountRef.current = createdStepsCount
    load()
  }, [createdStepsCount, load])

  const retry = useCallback(() => {
    setState({ status: 'loading' })
    load()
  }, [load])

  const removeStep = useCallback(
    (stepId: string) => {
      setState((currentState) => withoutStep(currentState, stepId))
      // Also outdates a load that may still hold the deleted step.
      load()
    },
    [load],
  )

  return { state, load, retry, removeStep }
}
