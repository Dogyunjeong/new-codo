import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../components/common/Toast'
import { useJourneyDetailLoader, type JourneyDetailState } from './useJourneyDetailLoader'
import { useOwnerFollow } from './useOwnerFollow'
import { useReloadAfterFailedPrivacy } from './useReloadAfterFailedPrivacy'
import { useStepPrivacy } from './useStepPrivacy'
import { useStepSaves } from './useStepSaves'

/** The journey page's data, with the viewer's own saves, follow and step privacy already applied. */
export const useJourneyDetail = (journeyId: string, viewerId: string | undefined) => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const [isRefreshing, setIsRefreshing] = useState(false)
  const { applySaves, setStepSaved, trackSavesReload } = useStepSaves()
  const { getFollowedFlag, isFollowSaving, setOwnerFollowed, trackFollowReload } = useOwnerFollow()
  const { applyPrivacy, setStepPrivate: saveStepPrivacy, trackPrivacyReload } = useStepPrivacy()

  const trackReload = useCallback(() => {
    const showReloadedSaves = trackSavesReload()
    const showReloadedFollow = trackFollowReload()
    const showReloadedPrivacy = trackPrivacyReload()

    return () => {
      showReloadedSaves()
      showReloadedFollow()
      showReloadedPrivacy()
    }
  }, [trackFollowReload, trackPrivacyReload, trackSavesReload])

  const showReloadError = useCallback(
    () => showToast({ variant: 'error', message: t('journey.detail.refreshError') }),
    [showToast, t],
  )

  const {
    state: loadedState,
    load,
    reloadQuietly,
    retry,
    removeStep,
  } = useJourneyDetailLoader({ journeyId, viewerId, onLoadStart: trackReload, onReloadFailed: showReloadError })
  const setStepPrivate = useReloadAfterFailedPrivacy(saveStepPrivacy, reloadQuietly)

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
        steps: detail.steps.map(applySaves).map(applyPrivacy),
      },
    }
  }, [applyPrivacy, applySaves, getFollowedFlag, loadedState])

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
    setStepSaved,
    setStepPrivate,
    isFollowSaving,
    setOwnerFollowed,
  }
}

export type JourneyDetailController = ReturnType<typeof useJourneyDetail>
