import type { JourneySummary } from '@base/shared-types'
import { usePathname, useRouter } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { waitForIosModalTransition } from '../waitForIosModalTransition'

const JOURNEY_FORM_PATH = '/journey-form'

/**
 * From `leaving` to `returning` the modal is hidden, because it would cover the
 * journey form. On iOS the journey sheet must be gone before that.
 */
type DetourStage =
  | 'none'
  | 'closingSheet'
  | 'leaving'
  | 'onJourneyForm'
  | 'returning'
  | 'choosingJourney'

interface UseJourneyFormDetourOptions {
  journeys: JourneySummary[]
  /** Must be stable, like `onJourneyCreated`. */
  reloadJourneys: () => Promise<JourneySummary[] | null>
  onJourneyCreated: (journeyId: string) => void
}

/** Lets the person create a journey halfway through a step, and brings them back to the step. */
export const useJourneyFormDetour = ({
  journeys,
  reloadJourneys,
  onJourneyCreated,
}: UseJourneyFormDetourOptions) => {
  const router = useRouter()
  const pathname = usePathname()
  const [stage, setStage] = useState<DetourStage>('none')
  const knownJourneyIds = useRef<string[]>([])
  // A second tap can come before the new stage is rendered.
  const isDetourStarted = useRef(false)

  const startDetour = (firstStage: 'closingSheet' | 'leaving'): boolean => {
    if (isDetourStarted.current) {
      return false
    }

    isDetourStarted.current = true
    knownJourneyIds.current = journeys.map((journey) => journey.id)
    setStage(firstStage)
    return true
  }

  const hideModalAndOpenForm = async () => {
    setStage('leaving')
    await waitForIosModalTransition()
    router.push(JOURNEY_FORM_PATH)
  }

  const openJourneyForm = async () => {
    if (startDetour('leaving')) {
      await hideModalAndOpenForm()
    }
  }

  /** Call it together with closing the journey sheet. */
  const openJourneyFormFromSheet = async () => {
    if (startDetour('closingSheet')) {
      await waitForIosModalTransition()
      await hideModalAndOpenForm()
    }
  }

  useEffect(() => {
    if (stage === 'leaving' && pathname === JOURNEY_FORM_PATH) {
      setStage('onJourneyForm')
      return
    }

    if (stage === 'onJourneyForm' && pathname !== JOURNEY_FORM_PATH) {
      setStage('returning')
    }
  }, [stage, pathname])

  useEffect(() => {
    if (stage !== 'returning') {
      return
    }

    let isCurrent = true

    const showModalAgain = async () => {
      await waitForIosModalTransition()

      if (isCurrent) {
        setStage('choosingJourney')
      }
    }

    showModalAgain()

    return () => {
      isCurrent = false
    }
  }, [stage])

  useEffect(() => {
    if (stage !== 'choosingJourney') {
      return
    }

    let isCurrent = true

    const chooseNewJourney = async () => {
      const reloadedJourneys = await reloadJourneys()

      if (!isCurrent) {
        return
      }

      const newJourney = reloadedJourneys?.find(({ id }) => !knownJourneyIds.current.includes(id))

      if (newJourney) {
        onJourneyCreated(newJourney.id)
      }

      isDetourStarted.current = false
      setStage('none')
    }

    chooseNewJourney()

    return () => {
      isCurrent = false
    }
  }, [stage, reloadJourneys, onJourneyCreated])

  const isAway = stage === 'leaving' || stage === 'onJourneyForm' || stage === 'returning'

  return {
    isAway,
    /** From the tap on: the form can still be on screen while the sheet and modal close. */
    isFormLocked: stage === 'closingSheet' || isAway,
    /** The step may still be on the journey from before. */
    isChoosingJourney: stage === 'choosingJourney',
    openJourneyForm,
    openJourneyFormFromSheet,
  }
}
