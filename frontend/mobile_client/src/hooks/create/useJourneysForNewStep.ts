import type { JourneySummary } from '@base/shared-types'
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { ProfileService } from '../../services/ProfileService'
import { useLoadTracker } from '../loading/useLoadTracker'

export interface JourneysForNewStep {
  /** Newest first. Empty until they are loaded; a failed reload keeps the ones from before. */
  journeys: JourneySummary[]
  isLoading: boolean
  hasFailed: boolean
  /** Null when loading failed, or when a newer load took over. */
  reload: () => Promise<JourneySummary[] | null>
}

type LoadingStatus = 'loading' | 'loaded' | 'failed'

/** The journeys a new step can go into: the signed-in user's, private ones included. Loads them on mount. */
export const useJourneysForNewStep = (): JourneysForNewStep => {
  const { user } = useAuth()
  const userId = user?.userId
  const [journeys, setJourneys] = useState<JourneySummary[]>([])
  const [loadingStatus, setLoadingStatus] = useState<LoadingStatus>('loading')
  const loadTracker = useLoadTracker()

  const reload = useCallback(async () => {
    if (!userId) {
      return null
    }

    const isLatestLoad = loadTracker.startLoad()
    setLoadingStatus('loading')

    try {
      const loadedJourneys = await ProfileService.getInstance().getJourneySummaries(userId)

      if (!isLatestLoad()) {
        return null
      }

      setJourneys(loadedJourneys)
      setLoadingStatus('loaded')
      return loadedJourneys
    } catch {
      if (isLatestLoad()) {
        setLoadingStatus('failed')
      }

      return null
    }
  }, [loadTracker, userId])

  useEffect(() => {
    reload()

    return () => {
      loadTracker.outdateLoads()
      setJourneys([])
      setLoadingStatus('loading')
    }
  }, [loadTracker, reload])

  return {
    journeys,
    isLoading: loadingStatus === 'loading',
    hasFailed: loadingStatus === 'failed',
    reload,
  }
}
