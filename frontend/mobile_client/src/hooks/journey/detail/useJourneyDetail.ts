import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../components/common/Toast'
import { useJourneyDetailLoader, type JourneyDetailState } from './useJourneyDetailLoader'
import { useOwnerFollow } from './useOwnerFollow'
import { useStepReactions } from './useStepReactions'

/** The journey page's data, with the viewer's own likes, saves and follow already applied. */
export const useJourneyDetail = (journeyId: string, viewerId: string | undefined) => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const [isRefreshing, setIsRefreshing] = useState(false)
  const { applyReactions, setStepLiked, setStepSaved, trackReactionsReload } = useStepReactions()
  const { getFollowedFlag, isFollowSaving, setOwnerFollowed, trackFollowReload } = useOwnerFollow()

  const trackReload = useCallback(() => {
    const showReloadedReactions = trackReactionsReload()
    const showReloadedFollow = trackFollowReload()

    return () => {
      showReloadedReactions()
      showReloadedFollow()
    }
  }, [trackFollowReload, trackReactionsReload])

  const {
    state: loadedState,
    load,
    retry,
    removeStep,
  } = useJourneyDetailLoader({ journeyId, viewerId, onLoadStart: trackReload })

  const state = useMemo((): JourneyDetailState => {
    if (loadedState.status !== 'ready') {
      return loadedState
    }

    const { detail } = loadedState

    return {
      status: 'ready',
      detail: {
        ...detail,
        isFollowingOwner: getFollowedFlag(detail.journey.userId) ?? detail.isFollowingOwner,
        steps: detail.steps.map(applyReactions),
      },
    }
  }, [applyReactions, getFollowedFlag, loadedState])

  const refresh = useCallback(async () => {
    setIsRefreshing(true)
    const loadResult = await load()
    setIsRefreshing(false)

    if (loadResult === 'failed') {
      showToast({ variant: 'error', message: t('journey.detail.refreshError') })
    }
  }, [load, showToast, t])

  return {
    state,
    isRefreshing,
    refresh,
    retry,
    removeStep,
    setStepLiked,
    setStepSaved,
    isFollowSaving,
    setOwnerFollowed,
  }
}

export type JourneyDetailController = ReturnType<typeof useJourneyDetail>
