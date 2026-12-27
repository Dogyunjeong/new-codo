import type { JourneySummary } from '@base/shared-types'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { ProfileService } from '../../services/ProfileService'

export interface MyJourneysState {
  /** Newest first. Empty until they are loaded; a failed reload keeps the ones from before. */
  journeys: JourneySummary[]
  isLoading: boolean
  hasFailed: boolean
  /** Null when loading failed, or when a newer load took over. */
  reload: () => Promise<JourneySummary[] | null>
}

type LoadingStatus = 'loading' | 'loaded' | 'failed'

/** The signed-in user's journeys, private ones included. Loads them on mount. */
export const useMyJourneys = (): MyJourneysState => {
  const { user } = useAuth()
  const userId = user?.userId
  const [journeys, setJourneys] = useState<JourneySummary[]>([])
  const [loadingStatus, setLoadingStatus] = useState<LoadingStatus>('loading')
  const latestLoadNumber = useRef(0)

  const reload = useCallback(async () => {
    if (!userId) {
      return null
    }

    latestLoadNumber.current += 1
    const loadNumber = latestLoadNumber.current
    setLoadingStatus('loading')

    try {
      const loadedJourneys = await ProfileService.getInstance().getJourneySummaries(userId)

      if (loadNumber !== latestLoadNumber.current) {
        return null
      }

      setJourneys(loadedJourneys)
      setLoadingStatus('loaded')
      return loadedJourneys
    } catch {
      if (loadNumber === latestLoadNumber.current) {
        setLoadingStatus('failed')
      }

      return null
    }
  }, [userId])

  useEffect(() => {
    reload()

    return () => {
      // Outdates a load that is still running, so its answer is dropped.
      latestLoadNumber.current += 1
      setJourneys([])
      setLoadingStatus('loading')
    }
  }, [reload])

  return {
    journeys,
    isLoading: loadingStatus === 'loading',
    hasFailed: loadingStatus === 'failed',
    reload,
  }
}
