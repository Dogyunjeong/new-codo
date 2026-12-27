import type { StepDetails } from '@base/shared-types'
import { useNavigation, useRouter } from 'expo-router'
import { useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Linking } from 'react-native'
import { useToast } from '../../components/common/Toast'
import { useAddStepModal } from '../../contexts/AddStepModalContext'
import { useAuth } from '../../contexts/AuthContext'
import { PostService } from '../../services/PostService'
import { shareText } from './shareText'
import { publishStepChange } from './stepChanges'
import { toggleLikeReaction, toggleSaveReaction } from './stepReactions'
import { toWebAddress } from './webAddress'

export interface StepActions {
  toggleStepLiked: (step: StepDetails) => Promise<void>
  toggleStepSaved: (step: StepDetails) => Promise<void>
  /** Resolves to whether the step is gone. */
  deleteStep: (step: StepDetails) => Promise<boolean>
  /** Resolves when the share sheet is closed. */
  shareStep: (step: StepDetails) => Promise<void>
  openStep: (stepId: string) => void
  openAuthor: (userId: string) => void
  openJourney: (journeyId: string) => void
  openLink: (url: string) => Promise<void>
  relateToStep: (stepId: string) => void
}

/** Everything a person can do with a step. The result is stable, so rows that get it can be memoized. */
export const useStepActions = (): StepActions => {
  const { t } = useTranslation()
  const router = useRouter()
  const navigation = useNavigation()
  const { showToast } = useToast()
  const { showModal } = useAddStepModal()
  const { user } = useAuth()
  const currentUserId = user?.userId

  const showError = useCallback(
    (message: string) => showToast({ message, variant: 'error' }),
    [showToast],
  )

  const toggleStepLiked = useCallback(
    async (step: StepDetails) => {
      const isLikeUpdated = await toggleLikeReaction(step)

      if (!isLikeUpdated) {
        showError(t('feed.toasts.likeFailed'))
      }
    },
    [showError, t],
  )

  const toggleStepSaved = useCallback(
    async (step: StepDetails) => {
      const isSaveUpdated = await toggleSaveReaction(step)

      if (!isSaveUpdated) {
        showError(t('feed.toasts.saveFailed'))
      }
    },
    [showError, t],
  )

  const deleteStep = useCallback(
    async (step: StepDetails) => {
      try {
        await PostService.getInstance().deleteStep(step.id)
      } catch {
        showError(t('feed.toasts.deleteStepFailed'))
        return false
      }

      publishStepChange({ type: 'deleted', stepId: step.id })
      return true
    },
    [showError, t],
  )

  const shareStep = useCallback(
    async (step: StepDetails) => {
      // A step can be photos only; its journey then says what it is about.
      const textToShare = [
        step.content || step.journey?.title,
        step.linkUrl,
        [step.author.displayName, t('common.appName')].join(' • '),
      ]
        .filter(Boolean)
        .join('\n\n')

      try {
        const shareOutcome = await shareText(textToShare)

        if (shareOutcome === 'copied') {
          showToast({ message: t('feed.toasts.shareCopied'), variant: 'success' })
        }
      } catch {
        showError(t('feed.toasts.shareFailed'))
      }
    },
    [showError, showToast, t],
  )

  // `navigate` and not `push`: a double tap must not open the same screen twice.
  const openStep = useCallback(
    (stepId: string) => router.navigate({ pathname: '/step/[stepId]', params: { stepId } }),
    [router],
  )

  const openOwnProfile = useCallback(() => {
    // On a screen above the tabs, `navigate` would open a second copy of all tabs.
    if (navigation.getState()?.type === 'stack') {
      router.dismissTo('/profile')
      return
    }

    router.navigate('/profile')
  }, [navigation, router])

  const openAuthor = useCallback(
    (userId: string) => {
      if (userId === currentUserId) {
        openOwnProfile()
        return
      }

      router.navigate({ pathname: '/user/[userId]', params: { userId } })
    },
    [currentUserId, openOwnProfile, router],
  )

  const openJourney = useCallback(
    (journeyId: string) =>
      router.navigate({ pathname: '/journey/[journeyId]', params: { journeyId } }),
    [router],
  )

  const openLink = useCallback(
    async (url: string) => {
      const webAddress = toWebAddress(url)

      if (!webAddress) {
        showError(t('feed.toasts.openLinkFailed'))
        return
      }

      try {
        await Linking.openURL(webAddress)
      } catch {
        showError(t('feed.toasts.openLinkFailed'))
      }
    },
    [showError, t],
  )

  const relateToStep = useCallback(
    (stepId: string) => showModal({ inspiredByStepId: stepId }),
    [showModal],
  )

  return useMemo(
    () => ({
      toggleStepLiked,
      toggleStepSaved,
      deleteStep,
      shareStep,
      openStep,
      openAuthor,
      openJourney,
      openLink,
      relateToStep,
    }),
    [
      toggleStepLiked,
      toggleStepSaved,
      deleteStep,
      shareStep,
      openStep,
      openAuthor,
      openJourney,
      openLink,
      relateToStep,
    ],
  )
}
