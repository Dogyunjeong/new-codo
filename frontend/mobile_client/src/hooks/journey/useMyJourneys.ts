import type { OwnJourney } from '@base/shared-types'
import { useIsFocused } from '@react-navigation/native'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../components/common/Toast'
import { useAddStepModal } from '../../contexts/AddStepModalContext'
import { useAuth } from '../../contexts/AuthContext'
import { useLoadTracker } from '../loading/useLoadTracker'
import { loadMyJourneys } from './loadMyJourneys'

interface LoadedJourneys {
  userId: string
  journeys: OwnJourney[]
}

export interface MyJourneysState {
  /** Undefined until the first load succeeds. */
  journeys?: OwnJourney[]
  /** The first load failed, so there is nothing to show. */
  hasLoadFailed: boolean
  /** Pulled down to refresh */
  isRefreshing: boolean
  refresh: () => void
  retry: () => void
}

/** The signed-in user's journeys. They reload on focus and after a new step. */
export const useMyJourneys = (): MyJourneysState => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const { createdStepsCount } = useAddStepModal()
  const userId = useAuth().user?.userId
  const isFocused = useIsFocused()

  const [loadedJourneys, setLoadedJourneys] = useState<LoadedJourneys>()
  const [hasLoadFailed, setHasLoadFailed] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const loadTracker = useLoadTracker()

  // After another user signs in, the previous user's journeys must not show.
  const journeys = loadedJourneys?.userId === userId ? loadedJourneys?.journeys : undefined
  const hasJourneysToKeep = useRef(false)

  useEffect(() => {
    hasJourneysToKeep.current = journeys !== undefined
  }, [journeys])

  const load = useCallback(async () => {
    if (!userId) {
      return
    }

    const isLatestLoad = loadTracker.startLoad()
    setHasLoadFailed(false)

    try {
      const newestJourneys = await loadMyJourneys(userId)

      if (!isLatestLoad()) {
        return
      }

      setLoadedJourneys({ userId, journeys: newestJourneys })
    } catch {
      if (!isLatestLoad()) {
        return
      }

      if (hasJourneysToKeep.current) {
        showToast({ message: t('journey.myJourneys.loadError'), variant: 'error' })
      }

      setHasLoadFailed(!hasJourneysToKeep.current)
    }

    setIsRefreshing(false)
  }, [loadTracker, showToast, t, userId])

  /** Its late answer is ignored, so no toast appears over another screen. */
  const cancelLoad = useCallback(() => {
    loadTracker.outdateLoads()
    setIsRefreshing(false)
  }, [loadTracker])

  useEffect(() => {
    if (!isFocused) {
      return
    }

    load()

    return cancelLoad
  }, [cancelLoad, createdStepsCount, isFocused, load])

  const refresh = useCallback(() => {
    // Nothing loads without a reader, so the spinner would never stop.
    if (!userId) {
      return
    }

    setIsRefreshing(true)
    load()
  }, [load, userId])

  return { journeys, hasLoadFailed, isRefreshing, refresh, retry: load }
}
