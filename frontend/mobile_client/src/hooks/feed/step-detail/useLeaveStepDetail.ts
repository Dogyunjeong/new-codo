import { useRouter } from 'expo-router'
import { useCallback } from 'react'

/** Goes back, or to Home when the step was opened by a direct link and there is no way back. */
export const useLeaveStepDetail = () => {
  const router = useRouter()

  return useCallback(() => {
    if (router.canGoBack()) {
      router.back()
      return
    }

    router.replace('/')
  }, [router])
}
