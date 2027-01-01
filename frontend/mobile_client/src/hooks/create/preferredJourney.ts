import type { JourneySummary } from '@base/shared-types'

/** Leaves out the places where there is no journey id. */
export const keepJourneyIds = (journeyIds: (string | null | undefined)[]): string[] =>
  journeyIds.filter((journeyId): journeyId is string => Boolean(journeyId))

/** The first preferred journey that still exists, or else the first of all journeys. */
export const findPreferredJourney = (
  journeys: JourneySummary[],
  preferredJourneyIds: string[]
): JourneySummary | null => {
  const preferredJourneys = preferredJourneyIds.flatMap((journeyId) =>
    journeys.filter((journey) => journey.id === journeyId)
  )

  return preferredJourneys[0] ?? journeys[0] ?? null
}
