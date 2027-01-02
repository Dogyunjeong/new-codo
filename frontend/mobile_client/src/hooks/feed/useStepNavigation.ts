import type { PostSource } from '@base/shared-types'
import { useNavigation, useRouter } from 'expo-router'
import { useCallback, useMemo } from 'react'
import { useAddStepModal } from '../../contexts/AddStepModalContext'
import { useAuth } from '../../contexts/AuthContext'

export interface StepNavigation {
  openStep: (stepId: string) => void
  openAuthor: (userId: string) => void
  openJourney: (journeyId: string) => void
  openPartnerApp: (source: PostSource) => void
  relateToStep: (stepId: string) => void
}

/** Where the parts of a step lead inside the app. */
export const useStepNavigation = (): StepNavigation => {
  const router = useRouter()
  const navigation = useNavigation()
  const { showModal } = useAddStepModal()
  const { user } = useAuth()
  const currentUserId = user?.userId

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

  const openPartnerApp = useCallback(
    (source: PostSource) =>
      router.navigate({ pathname: '/partner-app/[source]', params: { source } }),
    [router],
  )

  const relateToStep = useCallback(
    (stepId: string) => showModal({ inspiredByStepId: stepId }),
    [showModal],
  )

  return useMemo(
    () => ({ openStep, openAuthor, openJourney, openPartnerApp, relateToStep }),
    [openStep, openAuthor, openJourney, openPartnerApp, relateToStep],
  )
}
