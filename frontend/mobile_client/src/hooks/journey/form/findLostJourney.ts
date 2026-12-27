import { AuthService } from '../../../services/AuthService'
import { ProfileService } from '../../../services/ProfileService'

/** A create that failed without an answer, so the journey may be stored all the same. */
export interface UnansweredCreate {
  title: string
  startedAt: Date
}

/** The journey gets its date right when the create starts. */
const MAX_DATE_DIFFERENCE_MS = 1000

const isCreatedBy = (
  { title, startedAt }: UnansweredCreate,
  journey: { title: string; createdAt: Date }
): boolean => {
  const dateDifferenceMs = journey.createdAt.getTime() - startedAt.getTime()

  return (
    journey.title === title && dateDifferenceMs >= 0 && dateDifferenceMs <= MAX_DATE_DIFFERENCE_MS
  )
}

/** The id of the journey that the create stored, if it did. Throws without a connection. */
export const findLostJourneyId = async (
  unansweredCreate: UnansweredCreate
): Promise<string | undefined> => {
  const user = await AuthService.getInstance().getCurrentUser()

  if (!user) {
    return undefined
  }

  const journeys = await ProfileService.getInstance().getJourneySummaries(user.userId)
  return journeys.find((journey) => isCreatedBy(unansweredCreate, journey))?.id
}
