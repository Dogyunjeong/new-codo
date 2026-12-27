import { useCallback, useState } from 'react'
import { ProfileService } from '../../../services/ProfileService'

/** `deleteJourney` resolves to false when the journey could not be deleted. */
export const useDeleteJourney = (journeyId: string) => {
  const [isDeleting, setIsDeleting] = useState(false)

  const deleteJourney = useCallback(async (): Promise<boolean> => {
    setIsDeleting(true)
    const isDeleted = await ProfileService.getInstance().deleteJourney(journeyId)
    setIsDeleting(false)

    return isDeleted
  }, [journeyId])

  return { isDeleting, deleteJourney }
}
