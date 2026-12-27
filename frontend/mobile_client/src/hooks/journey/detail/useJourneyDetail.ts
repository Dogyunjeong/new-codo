import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../components/common/Toast'
import { useJourneyDetailLoader, type JourneyDetailState } from './useJourneyDetailLoader'
import { useJourneyStepReactions } from './useJourneyStepReactions'
import { useOwnerFollow } from './useOwnerFollow'

/** The journey page's data, with the viewer's own likes, saves and follow already applied. */
export const useJourneyDetail = (journeyId: string, viewerId: string | undefined) => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const [isRefreshing, setIsRefreshing] = useState(false)
  const { applyReactions, setStepLiked, setStepSaved, trackReactionsReload } =
    useJourneyStepReactions()
  const { getFollowedFlag, isFollowSaving, setOwnerFollowed, trackFollowReload } = useOwnerFollow()

  const trackReload = useCallback(() => {
    const showReloadedReactions = trackReactionsReload()
    const showReloadedFollow = trackFollowReload()

    return () => {
      showReloadedReactions()
      showReloadedFollow()
    }
  }, [trackFollowReload, trackReactionsReload])

  const showReloadError = useCallback(
    () => showToast({ variant: 'error', message: t('journey.detail.refreshError') }),
    [showToast, t],
  )

  const {
    state: loadedState,
    load,
    retry,
    removeStep,
  } = useJourneyDetailLoader({ journeyId, viewerId, onLoadStart: trackReload, onReloadFailed: showReloadError })

  const state = useMemo((): JourneyDetailState => {
    if (loadedState.status !== 'ready') {
      return loadedState
    }

    const { detail } = loadedState

    return {
      ...loadedState,
      detail: {
        ...detail,
        isFollowingOwner: getFollowedFlag(detail.journey.userId) ?? detail.isFollowingOwner,
        steps: detail.steps.map(applyReactions),
      },
    }
  }, [applyReactions, getFollowedFlag, loadedState])

  const refresh = useCallback(async () => {
    setIsRefreshing(true)
    await load()
    setIsRefreshing(false)
  }, [load])

  // An outdated journey may have become private in the meantime.
  const isShareable =
    state.status === 'ready' && !state.isOutdated && !state.detail.journey.isPrivate

  return {
    state,
    isShareable,
    isRefreshing,
    refresh,
    reload: load,
    retry,
    removeStep,
    setStepLiked,
    setStepSaved,
    isFollowSaving,
    setOwnerFollowed,
  }
}

export type JourneyDetailController = ReturnType<typeof useJourneyDetail>
