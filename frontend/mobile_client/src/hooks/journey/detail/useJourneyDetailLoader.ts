import { useFocusEffect } from 'expo-router'
import { useCallback, useRef, useState } from 'react'
import { createStepChangeRecord } from '../../feed/stepChangeRecord'
import { type StepChange, useStepChanges } from '../../feed/stepChanges'
import { useStepCreated } from '../../feed/useStepCreated'
import { useLoadTracker } from '../../loading/useLoadTracker'
import { applyLikeChange } from './applyLikeChange'
import { JourneyDetail, loadJourneyDetail } from './loadJourneyDetail'

export type JourneyDetailState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'notAvailable' }
  /** `isOutdated`: the last reload failed, so the journey may have changed since. */
  | { status: 'ready'; detail: JourneyDetail; isOutdated: boolean }

interface JourneyDetailLoaderOptions {
  journeyId: string
  viewerId: string | undefined
  /** Called when a load starts; the function it returns, once the new data is shown. Must be stable. */
  onLoadStart: () => () => void
  /** The journey from before is still on screen. Must be stable. */
  onReloadFailed: () => void
}

const toLoadedState = (detail: JourneyDetail | null): JourneyDetailState => {
  if (!detail) {
    return { status: 'notAvailable' }
  }

  return { status: 'ready', detail, isOutdated: false }
}

/** A failed reload keeps the journey that is already on screen. */
const toFailedState = (state: JourneyDetailState): JourneyDetailState => {
  if (state.status === 'ready') {
    return { ...state, isOutdated: true }
  }

  return { status: 'error' }
}

const withoutStep = (state: JourneyDetailState, stepId: string): JourneyDetailState => {
  if (state.status !== 'ready') {
    return state
  }

  const steps = state.detail.steps.filter((step) => step.id !== stepId)
  return { ...state, detail: { ...state.detail, steps } }
}

const withLikeChange = (state: JourneyDetailState, change: StepChange): JourneyDetailState => {
  if (state.status !== 'ready') {
    return state
  }

  return { ...state, detail: applyLikeChange(state.detail, change) }
}

/** Loads the journey on every visit and after every new step. Only the first load shows as loading. */
export const useJourneyDetailLoader = ({
  journeyId,
  viewerId,
  onLoadStart,
  onReloadFailed,
}: JourneyDetailLoaderOptions) => {
  const [state, setState] = useState<JourneyDetailState>({ status: 'loading' })
  const loadTracker = useLoadTracker()
  const isJourneyShownRef = useRef(false)
  const [stepChangeRecord] = useState(createStepChangeRecord)

  const loadJourney = useCallback(async (onFailed: () => void): Promise<void> => {
    const isLatestLoad = loadTracker.startLoad()
    const handleLoaded = onLoadStart()
    const getChangesSinceStart = stepChangeRecord.trackChanges()

    try {
      const detail = await loadJourneyDetail(journeyId, viewerId)

      if (!isLatestLoad()) {
        return
      }

      handleLoaded()
      isJourneyShownRef.current = detail !== null
      setState(getChangesSinceStart().reduce(withLikeChange, toLoadedState(detail)))
    } catch {
      if (!isLatestLoad()) {
        return
      }

      setState(toFailedState)

      if (isJourneyShownRef.current) {
        onFailed()
      }
    }
  }, [journeyId, loadTracker, onLoadStart, stepChangeRecord, viewerId])

  const load = useCallback(() => loadJourney(onReloadFailed), [loadJourney, onReloadFailed])

  /** For a reload after another failure, whose message must stay on screen. */
  const reloadQuietly = useCallback(() => loadJourney(() => undefined), [loadJourney])

  useFocusEffect(
    useCallback(() => {
      load()

      return loadTracker.outdateLoads
    }, [load, loadTracker]),
  )

  useStepCreated(load)

  const showLikeChange = useCallback(
    (change: StepChange) => {
      stepChangeRecord.addChange(change)
      setState((currentState) => withLikeChange(currentState, change))
    },
    [stepChangeRecord],
  )

  useStepChanges(showLikeChange)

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

  return { state, load, reloadQuietly, retry, removeStep }
}
