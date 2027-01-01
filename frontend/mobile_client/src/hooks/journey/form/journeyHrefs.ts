import type { Href } from 'expo-router'

export const MY_JOURNEYS_HREF: Href = '/journey'

export const getJourneyHref = (journeyId: string): Href => ({
  pathname: '/journey/[journeyId]',
  params: { journeyId },
})
