import { useCallback, useState } from 'react'
import { PostService } from '../../../services/PostService'
import { failWhenTooSlow } from '../../saving/failWhenTooSlow'
import { DELETE_TIMEOUT_MS } from './deleteTimeout'

/** `deleteStep` resolves to false when the step could not be deleted in time. */
export const useDeleteStep = () => {
  const [isDeleting, setIsDeleting] = useState(false)

  const deleteStep = useCallback(async (stepId: string): Promise<boolean> => {
    setIsDeleting(true)

    try {
      await failWhenTooSlow(PostService.getInstance().deleteStep(stepId), DELETE_TIMEOUT_MS)
      return true
    } catch {
      return false
    } finally {
      setIsDeleting(false)
    }
  }, [])

  return { isDeleting, deleteStep }
}
