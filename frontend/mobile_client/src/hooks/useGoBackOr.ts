import { Href, useRouter } from 'expo-router'
import { useCallback } from 'react'

/** Goes back, or to `fallbackHref` when a link opened this screen directly and there is no earlier one. */
export const useGoBackOr = (fallbackHref: Href) => {
  const router = useRouter()

  return useCallback(() => {
    if (router.canGoBack()) {
      router.back()
      return
    }

    router.replace(fallbackHref)
  }, [fallbackHref, router])
}
