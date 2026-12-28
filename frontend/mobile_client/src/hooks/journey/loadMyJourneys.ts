import type { OwnJourney } from '@base/shared-types'
import { ProfileService } from '../../services/ProfileService'
import { requireServerConnection } from './requireServerConnection'

/** With the user's private steps. Throws when the server can't be reached. */
export const loadMyJourneys = async (userId: string): Promise<OwnJourney[]> => {
  const [journeys] = await Promise.all([
    ProfileService.getInstance().getOwnJourneys(),
    requireServerConnection('users', userId),
  ])

  return journeys
}
