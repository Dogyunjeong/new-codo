import { useRouter } from 'expo-router'
import { useCallback } from 'react'

/** Goes back, or to the Profile tab when a link opened the screen directly. */
export const useGoBackToProfile = () => {
  const router = useRouter()

  return useCallback(() => {
    if (router.canGoBack()) {
      router.back()
      return
    }

    router.replace('/(tabs)/profile')
  }, [router])
}
