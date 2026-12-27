import { useRouter } from 'expo-router'
import { useCallback } from 'react'

/** Goes back, or to Settings when a link opened the screen directly. */
export const useGoBackToSettings = () => {
  const router = useRouter()

  return useCallback(() => {
    if (router.canGoBack()) {
      router.back()
      return
    }

    router.replace('/settings')
  }, [router])
}
