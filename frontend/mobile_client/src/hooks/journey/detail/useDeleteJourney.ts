import { useCallback, useState } from 'react'
import { ProfileService } from '../../../services/ProfileService'
import { failWhenTooSlow } from '../../saving/failWhenTooSlow'
import { DELETE_TIMEOUT_MS } from './deleteTimeout'

/** `deleteJourney` resolves to false when the journey could not be deleted in time. */
export const useDeleteJourney = (journeyId: string) => {
  const [isDeleting, setIsDeleting] = useState(false)

  const deleteJourney = useCallback(async (): Promise<boolean> => {
    setIsDeleting(true)

    try {
      return await failWhenTooSlow(
        ProfileService.getInstance().deleteJourney(journeyId),
        DELETE_TIMEOUT_MS,
      )
    } catch {
      return false
    } finally {
      setIsDeleting(false)
    }
  }, [journeyId])

  return { isDeleting, deleteJourney }
}
