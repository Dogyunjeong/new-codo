import { useRouter } from 'expo-router'
import { useCallback } from 'react'
import { useAuth } from '../../contexts/AuthContext'

/** Where the rows and cards of Discover and Search lead. */
export const useOpenDiscoverItem = () => {
  const router = useRouter()
  const { user } = useAuth()
  const currentUserId = user?.userId

  const openPerson = useCallback(
    (userId: string) => {
      if (userId === currentUserId) {
        router.navigate('/(tabs)/profile')
        return
      }

      router.push({ pathname: '/user/[userId]', params: { userId } })
    },
    [currentUserId, router],
  )

  const openJourney = useCallback(
    (journeyId: string) => router.push({ pathname: '/journey/[journeyId]', params: { journeyId } }),
    [router],
  )

  const openStep = useCallback(
    (stepId: string) => router.push({ pathname: '/step/[stepId]', params: { stepId } }),
    [router],
  )

  return { openPerson, openJourney, openStep }
}
