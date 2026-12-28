import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../components/common/Toast'
import { useJourneyDetailLoader, type JourneyDetailState } from './useJourneyDetailLoader'
import { useJourneyStepReactions } from './useJourneyStepReactions'
import { useOwnerFollow } from './useOwnerFollow'
import { useStepPrivacy } from './useStepPrivacy'

/** The journey page's data, with the viewer's own likes, saves, follow and step privacy already applied. */
export const useJourneyDetail = (journeyId: string, viewerId: string | undefined) => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const [isRefreshing, setIsRefreshing] = useState(false)
  const { applyReactions, setStepLiked, setStepSaved, trackReactionsReload } =
    useJourneyStepReactions()
  const { getFollowedFlag, isFollowSaving, setOwnerFollowed, trackFollowReload } = useOwnerFollow()
  const { applyPrivacy, setStepPrivate, trackPrivacyReload } = useStepPrivacy()

  const trackReload = useCallback(() => {
    const showReloadedReactions = trackReactionsReload()
    const showReloadedFollow = trackFollowReload()
    const showReloadedPrivacy = trackPrivacyReload()

    return () => {
      showReloadedReactions()
      showReloadedFollow()
      showReloadedPrivacy()
    }
  }, [trackFollowReload, trackPrivacyReload, trackReactionsReload])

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
        steps: detail.steps.map(applyReactions).map(applyPrivacy),
      },
    }
  }, [applyPrivacy, applyReactions, getFollowedFlag, loadedState])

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
    setStepPrivate,
    isFollowSaving,
    setOwnerFollowed,
  }
}

export type JourneyDetailController = ReturnType<typeof useJourneyDetail>
