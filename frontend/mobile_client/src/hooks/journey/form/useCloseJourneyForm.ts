import { Href, useRouter } from 'expo-router'

export const MY_JOURNEYS_HREF: Href = '/journey'

export const getJourneyHref = (journeyId: string): Href => ({
  pathname: '/journey/[journeyId]',
  params: { journeyId },
})

/** Goes back, or to `fallbackHref` when a link opened the form and there is no earlier screen. */
export const useCloseJourneyForm = (fallbackHref: Href) => {
  const router = useRouter()

  return () => {
    if (router.canGoBack()) {
      router.back()
      return
    }

    router.replace(fallbackHref)
  }
}
