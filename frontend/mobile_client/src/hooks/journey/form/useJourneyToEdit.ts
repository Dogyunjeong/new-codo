import type { JourneySummary } from '@base/shared-types'
import { useEffect, useState } from 'react'
import { useAuth } from '../../../contexts/AuthContext'
import { ProfileService } from '../../../services/ProfileService'
import { isJourneyAccessDenied } from '../isJourneyAccessDenied'
import { failWhenTooSlow } from '../../saving/failWhenTooSlow'
import { getWriteQueue } from '../../saving/writeQueue'

type JourneyToEditState =
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'notAvailable' }
  | { status: 'ready'; journey: JourneySummary }

const EARLIER_WRITES_TIMEOUT_MS = 10_000

/** Null when the journey is gone or belongs to someone else. */
const findOwnJourney = async (
  journeyId: string,
  userId: string | undefined
): Promise<JourneySummary | null> => {
  try {
    const journey = await ProfileService.getInstance().getJourneySummary(journeyId)

    if (journey?.userId !== userId) {
      return null
    }

    return journey
  } catch (error) {
    // Firestore refuses to show someone else's private journey.
    if (isJourneyAccessDenied(error)) {
      return null
    }

    throw error
  }
}

const loadJourneyToEdit = async (
  journeyId: string,
  userId: string | undefined
): Promise<JourneyToEditState> => {
  try {
    // Until a discarded save is undone, Firestore shows the values that will go away.
    await failWhenTooSlow(
      getWriteQueue(`journeys/${journeyId}`).waitUntilEmpty(),
      EARLIER_WRITES_TIMEOUT_MS
    )
    const journey = await findOwnJourney(journeyId, userId)

    if (!journey) {
      return { status: 'notAvailable' }
    }

    return { status: 'ready', journey }
  } catch {
    return { status: 'failed' }
  }
}

export const useJourneyToEdit = (journeyId: string) => {
  const { user } = useAuth()
  const userId = user?.userId
  const [journeyState, setJourneyState] = useState<JourneyToEditState>({ status: 'loading' })
  const [retriesCount, setRetriesCount] = useState(0)

  useEffect(() => {
    let isLatestLoad = true
    setJourneyState({ status: 'loading' })

    loadJourneyToEdit(journeyId, userId).then((loadedState) => {
      if (isLatestLoad) {
        setJourneyState(loadedState)
      }
    })

    return () => {
      isLatestLoad = false
    }
  }, [journeyId, userId, retriesCount])

  return { journeyState, retry: () => setRetriesCount((count) => count + 1) }
}
