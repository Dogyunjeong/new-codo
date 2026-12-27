import type { StepDetails } from '@base/shared-types'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../components/common/Toast'
import { PostService } from '../../../services/PostService'
import { failWhenTooSlow } from '../failWhenTooSlow'
import { useOptimisticFlags } from './useOptimisticFlags'

const saveStepLiked = (stepId: string, isLiked: boolean): Promise<void> =>
  PostService.getInstance().setStepLiked(stepId, isLiked)

const SAVE_TIMEOUT_MS = 10_000

/**
 * Without a connection this write waits instead of failing, and is still sent
 * later. So after a failure the opposite is written behind it, and the step ends
 * up as the screen shows it.
 */
const saveStepSaved = async (stepId: string, isSaved: boolean): Promise<void> => {
  const postService = PostService.getInstance()

  try {
    await failWhenTooSlow(postService.setStepSaved(stepId, isSaved), SAVE_TIMEOUT_MS)
  } catch (error) {
    postService.setStepSaved(stepId, !isSaved).catch(() => undefined)
    throw error
  }
}

const getLikesCount = (step: StepDetails, isLikedByMe: boolean): number =>
  Math.max(0, step.likesCount + Number(isLikedByMe) - Number(step.isLikedByMe))

/** Likes and saves that show at once and go back with a toast when they can't be saved. */
export const useStepReactions = () => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const {
    getFlag: getLikedFlag,
    changeFlag: changeLikedFlag,
    trackReload: trackLikesReload,
  } = useOptimisticFlags(saveStepLiked)
  const {
    getFlag: getSavedFlag,
    changeFlag: changeSavedFlag,
    trackReload: trackSavesReload,
  } = useOptimisticFlags(saveStepSaved)

  const applyReactions = useCallback(
    (step: StepDetails): StepDetails => {
      const isLikedByMe = getLikedFlag(step.id) ?? step.isLikedByMe

      return {
        ...step,
        isLikedByMe,
        likesCount: getLikesCount(step, isLikedByMe),
        isSavedByMe: getSavedFlag(step.id) ?? step.isSavedByMe,
      }
    },
    [getLikedFlag, getSavedFlag],
  )

  const setStepLiked = useCallback(
    async (stepId: string, isLiked: boolean) => {
      const failedValue = await changeLikedFlag(stepId, isLiked)

      if (failedValue === undefined) {
        return
      }

      showToast({
        variant: 'error',
        message: failedValue
          ? t('journey.detail.reactionErrors.like')
          : t('journey.detail.reactionErrors.unlike'),
      })
    },
    [changeLikedFlag, showToast, t],
  )

  const setStepSaved = useCallback(
    async (stepId: string, isSaved: boolean) => {
      const failedValue = await changeSavedFlag(stepId, isSaved)

      if (failedValue === undefined) {
        return
      }

      showToast({
        variant: 'error',
        message: failedValue
          ? t('journey.detail.reactionErrors.save')
          : t('journey.detail.reactionErrors.removeFromSaved'),
      })
    },
    [changeSavedFlag, showToast, t],
  )

  const trackReactionsReload = useCallback(() => {
    const showReloadedLikes = trackLikesReload()
    const showReloadedSaves = trackSavesReload()

    return () => {
      showReloadedLikes()
      showReloadedSaves()
    }
  }, [trackLikesReload, trackSavesReload])

  return { applyReactions, setStepLiked, setStepSaved, trackReactionsReload }
}
